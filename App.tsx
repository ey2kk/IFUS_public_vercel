import fs from 'fs';
import path from 'path';

const LOCAL_DB_PATH = path.join(process.cwd(), 'local_db.json');

// Helper to execute Upstash Redis commands if Vercel KV is configured
async function redisCmd(cmd: string[]): Promise<any> {
  const url = process.env.KV_REST_API_URL || process.env.REDIS_URL;
  const token = process.env.KV_REST_API_TOKEN;
  if (!url) {
    throw new Error("No Redis configuration link found.");
  }
  
  // Clean up URL if it has redis:// scheme to make it HTTP Rest compatible
  let restUrl = url;
  if (restUrl.startsWith('redis://') || restUrl.startsWith('rediss://')) {
    // If it's a Redis protocol link, and no Rest API is explicitly configured, 
    // we'll require Rest configuration or fallback to local db.
    throw new Error("Standard Redis protocol is not supported natively in REST serverless environment without Upstash Web API.");
  }

  const response = await fetch(restUrl, {
    method: 'POST',
    headers: {
      'Authorization': token ? `Bearer ${token}` : '',
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(cmd)
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(`Upstash Redis Rest API error: ${text}`);
  }

  const data = await response.json();
  return data.result;
}

// Helpers for reading/writing local JSON db
function readLocalDb(): Record<string, any> {
  try {
    if (fs.existsSync(LOCAL_DB_PATH)) {
      return JSON.parse(fs.readFileSync(LOCAL_DB_PATH, 'utf-8'));
    }
  } catch (err) {
    console.error("Failed to read local DB: ", err);
  }
  return {};
}

function writeLocalDb(data: Record<string, any>) {
  try {
    fs.writeFileSync(LOCAL_DB_PATH, JSON.stringify(data, null, 2), 'utf-8');
  } catch (err) {
    console.error("Failed to write local DB: ", err);
  }
}

// Universal key-value getter
async function getValue(key: string): Promise<any> {
  const isCloudEnabled = !!(process.env.KV_REST_API_URL && process.env.KV_REST_API_TOKEN);
  if (isCloudEnabled) {
    try {
      const raw = await redisCmd(["GET", key]);
      return raw ? JSON.parse(raw) : null;
    } catch (err) {
      console.warn(`[Cloud Sync] Fallback to local DB. AWS/Vercel Redis connection failed:`, err);
    }
  }
  
  const localDb = readLocalDb();
  return localDb[key] || null;
}

// Universal key-value setter
async function setValue(key: string, val: any): Promise<void> {
  const isCloudEnabled = !!(process.env.KV_REST_API_URL && process.env.KV_REST_API_TOKEN);
  if (isCloudEnabled) {
    try {
      await redisCmd(["SET", key, JSON.stringify(val)]);
      return;
    } catch (err) {
      console.warn(`[Cloud Sync] Fallback to local DB. AWS/Vercel Redis write failed:`, err);
    }
  }

  const localDb = readLocalDb();
  localDb[key] = val;
  writeLocalDb(localDb);
}

// Central handler
export async function handleSync(req: any, res: any) {
  // CORS Headers support
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  try {
    const isCloudEnabled = !!(process.env.KV_REST_API_URL && process.env.KV_REST_API_TOKEN);
    const action = req.body?.action || req.query?.action;

    if (!action) {
      return res.status(400).json({ 
        success: false, 
        error: "Missing action in request body or query parameter.",
        isCloudConnected: isCloudEnabled
      });
    }

    switch (action) {
      case 'GET_STATUS': {
        return res.status(200).json({
          success: true,
          isCloudConnected: isCloudEnabled,
          provider: isCloudEnabled ? 'Vercel KV (Upstash Redis)' : 'Local File JSON DB'
        });
      }

      case 'GET_GLOBAL_STATE': {
        const usersRegistry = await getValue('ifus_users_registry') || [];
        const couplesRegistry = await getValue('ifus_couples_registry') || [];
        return res.status(200).json({
          success: true,
          isCloudConnected: isCloudEnabled,
          usersRegistry,
          couplesRegistry
        });
      }

      case 'SAVE_USERS_REGISTRY': {
        const { usersRegistry } = req.body;
        if (!Array.isArray(usersRegistry)) {
          return res.status(400).json({ success: false, error: "usersRegistry must be an array" });
        }
        await setValue('ifus_users_registry', usersRegistry);
        return res.status(200).json({ success: true, isCloudConnected: isCloudEnabled });
      }

      case 'SAVE_COUPLES_REGISTRY': {
        const { couplesRegistry } = req.body;
        if (!Array.isArray(couplesRegistry)) {
          return res.status(400).json({ success: false, error: "couplesRegistry must be an array" });
        }
        await setValue('ifus_couples_registry', couplesRegistry);
        return res.status(200).json({ success: true, isCloudConnected: isCloudEnabled });
      }

      case 'GET_COUPLE_STATE': {
        const { coupleId } = req.body || req.query;
        if (!coupleId) {
          return res.status(400).json({ success: false, error: "Missing coupleId" });
        }

        const events = await getValue(`ifus_events_${coupleId}`);
        const universes = await getValue(`ifus_universes_${coupleId}`);
        const playedChoices = await getValue(`ifus_played_choices_${coupleId}`);
        const currentTimelineId = await getValue(`ifus_current_timeline_id_${coupleId}`);

        return res.status(200).json({
          success: true,
          isCloudConnected: isCloudEnabled,
          data: {
            events,
            universes,
            playedChoices,
            currentTimelineId
          }
        });
      }

      case 'SAVE_COUPLE_STATE': {
        const { coupleId, events, universes, playedChoices, currentTimelineId } = req.body;
        if (!coupleId) {
          return res.status(400).json({ success: false, error: "Missing coupleId" });
        }

        if (events !== undefined) {
          await setValue(`ifus_events_${coupleId}`, events);
        }
        if (universes !== undefined) {
          await setValue(`ifus_universes_${coupleId}`, universes);
        }
        if (playedChoices !== undefined) {
          await setValue(`ifus_played_choices_${coupleId}`, playedChoices);
        }
        if (currentTimelineId !== undefined) {
          await setValue(`ifus_current_timeline_id_${coupleId}`, currentTimelineId);
        }

        return res.status(200).json({ success: true, isCloudConnected: isCloudEnabled });
      }

      default: {
        return res.status(400).json({ success: false, error: `Unknown action: ${action}` });
      }
    }

  } catch (error: any) {
    console.error("[Sync API Error]: ", error);
    return res.status(500).json({ 
      success: false, 
      error: error.message || "Internal server error matches database sync."
    });
  }
}

// Standard Vercel default export handler
export default async function handler(req: any, res: any) {
  // Read body from JSON string if server sends standard stringified data
  if (req.body && typeof req.body === 'string') {
    try {
      req.body = JSON.parse(req.body);
    } catch(e) {}
  }
  return handleSync(req, res);
}
