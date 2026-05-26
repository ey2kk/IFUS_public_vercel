import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Heart, RefreshCw, LogOut, Award, Zap, Mail, Shield, Key, Sparkles, UserCheck } from 'lucide-react';
import { TimelineEvent, Perspective, Choice, LeaderboardStats, StickyNote, TimelineUniverse, IFUSUser, IFUSCouple } from './types';
import { INITIAL_EVENTS } from './initialData';
import TimelineView from './components/TimelineView';
import EventDetailPanel from './components/EventDetailPanel';
import Leaderboard from './components/Leaderboard';
import TimeTreeView from './components/TimeTreeView';
import { getCloudStatus, fetchGlobalState, saveCloudUsers, saveCloudCouples, fetchCoupleState, saveCoupleState, CloudStatus } from './cloudSync';

interface Toast {
  id: string;
  message: string;
}

export default function App() {
  const [perspective, setPerspective] = useState<Perspective>(null);
  const [landingStage, setLandingStage] = useState<'welcome' | 'auth_choice' | 'identity'>('welcome');
  const [events, setEvents] = useState<TimelineEvent[]>([]);
  const [selectedEventId, setSelectedEventId] = useState<string | null>(null);
  const [playedChoices, setPlayedChoices] = useState<Record<string, string>>({});
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [acknowledgedFastSpeed, setAcknowledgedFastSpeed] = useState<Record<string, boolean>>({});
  const [currentScreen, setCurrentScreen] = useState<'leaderboard' | 'timeline' | 'detail'>('timeline');
  const [showFastSpeedChoice, setShowFastSpeedChoice] = useState<Choice | null>(null);
  const [deleteDialogEventId, setDeleteDialogEventId] = useState<string | null>(null);
  const [showLeaderboard, setShowLeaderboard] = useState<boolean>(false);
  const [activeGameOverState, setActiveGameOverState] = useState<{ eventId: string; choice: Choice } | null>(null);
  const [activeFastSpeedState, setActiveFastSpeedState] = useState<{ eventId: string; choice: Choice } | null>(null);

  // Parallel Universe / Time Tree States
  const [currentTimelineId, setCurrentTimelineId] = useState<string>('main');
  const [universes, setUniverses] = useState<TimelineUniverse[]>([]);
  const [activeTimelineTab, setActiveTimelineTab] = useState<'list' | 'tree'>('list');
  const [activePortalState, setActivePortalState] = useState<{ eventId: string; choice: Choice } | null>(null);

  // User Accounts & Bindings States
  const [currentUser, setCurrentUser] = useState<IFUSUser | null>(null);
  const [activeCouple, setActiveCouple] = useState<IFUSCouple | null>(null);
  const [usersRegistry, setUsersRegistry] = useState<IFUSUser[]>([]);
  const [couplesRegistry, setCouplesRegistry] = useState<IFUSCouple[]>([]);

  // Auth Inputs States
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [authUsername, setAuthUsername] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authPerspective, setAuthPerspective] = useState<Perspective>('失效率');
  const [partnerInviteId, setPartnerInviteId] = useState('');

  // Global Time Observation Mode
  const [gameMode, setGameMode] = useState<'if' | 'us'>('us');

  // Cloud Synchronization state
  const [cloudStatus, setCloudStatus] = useState<CloudStatus | null>(null);
  const isSyncingRef = useRef<boolean>(false);

  // Helper to obtain isolated save suffix
  const getCoupleId = () => {
    return activeCouple ? activeCouple.id : 'demo';
  };

  // Fetch individual couple's cloud isolated state
  const syncGroupWithCloud = async (cId: string) => {
    isSyncingRef.current = true;
    try {
      const remote = await fetchCoupleState(cId);
      if (remote) {
        if (remote.events && remote.events.length > 0) {
          setEvents(remote.events);
          localStorage.setItem(`ifus_events_${cId}`, JSON.stringify(remote.events));
        } else {
          const localEvents = localStorage.getItem(`ifus_events_${cId}`) || JSON.stringify(INITIAL_EVENTS);
          await saveCoupleState(cId, { events: JSON.parse(localEvents) });
        }

        if (remote.universes && remote.universes.length > 0) {
          setUniverses(remote.universes);
          localStorage.setItem(`ifus_universes_${cId}`, JSON.stringify(remote.universes));
        } else {
          const localUniverses = localStorage.getItem(`ifus_universes_${cId}`);
          if (localUniverses) {
            await saveCoupleState(cId, { universes: JSON.parse(localUniverses) });
          }
        }

        if (remote.playedChoices) {
          setPlayedChoices(remote.playedChoices);
          localStorage.setItem(`ifus_played_choices_${cId}`, JSON.stringify(remote.playedChoices));
        } else {
          const localPlayed = localStorage.getItem(`ifus_played_choices_${cId}`);
          if (localPlayed) {
            await saveCoupleState(cId, { playedChoices: JSON.parse(localPlayed) });
          }
        }

        if (remote.currentTimelineId) {
          setCurrentTimelineId(remote.currentTimelineId);
          localStorage.setItem(`ifus_current_timeline_id_${cId}`, remote.currentTimelineId);
        } else {
          const localTimeline = localStorage.getItem(`ifus_current_timeline_id_${cId}`);
          if (localTimeline) {
            await saveCoupleState(cId, { currentTimelineId: localTimeline });
          }
        }
      }
    } catch (e) {
      console.error("[CloudSync] Failed to pull isolated couple data: ", e);
    } finally {
      isSyncingRef.current = false;
    }
  };

  // Periodic poll to fetch updates from the other partner (every 6 seconds)
  useEffect(() => {
    let active = true;
    const interval = setInterval(async () => {
      if (!active || isSyncingRef.current || !activeCouple) return;
      const cId = activeCouple.id;
      try {
        const remote = await fetchCoupleState(cId);
        if (!remote || !active) return;

        isSyncingRef.current = true;

        if (remote.events && remote.events.length > 0) {
          const localEventsStr = localStorage.getItem(`ifus_events_${cId}`);
          const remoteEventsStr = JSON.stringify(remote.events);
          if (localEventsStr !== remoteEventsStr) {
            setEvents(remote.events);
            localStorage.setItem(`ifus_events_${cId}`, remoteEventsStr);
            showToast("✨ 检测到新的笔录/平行支线，已自动云端同步！");
          }
        }

        if (remote.playedChoices) {
          const localPlayedStr = localStorage.getItem(`ifus_played_choices_${cId}`);
          const remotePlayedStr = JSON.stringify(remote.playedChoices);
          if (localPlayedStr !== remotePlayedStr) {
            setPlayedChoices(remote.playedChoices);
            localStorage.setItem(`ifus_played_choices_${cId}`, remotePlayedStr);
          }
        }

        if (remote.universes && remote.universes.length > 0) {
          const localUnivStr = localStorage.getItem(`ifus_universes_${cId}`);
          const remoteUnivStr = JSON.stringify(remote.universes);
          if (localUnivStr !== remoteUnivStr) {
            setUniverses(remote.universes);
            localStorage.setItem(`ifus_universes_${cId}`, remoteUnivStr);
          }
        }

        if (remote.currentTimelineId) {
          const localTimeline = localStorage.getItem(`ifus_current_timeline_id_${cId}`);
          if (localTimeline !== remote.currentTimelineId) {
            setCurrentTimelineId(remote.currentTimelineId);
            localStorage.setItem(`ifus_current_timeline_id_${cId}`, remote.currentTimelineId);
          }
        }
      } catch (err) {
        console.warn("Polling cloud state failed:", err);
      } finally {
        isSyncingRef.current = false;
      }
    }, 6000);

    return () => {
      active = false;
      clearInterval(interval);
    };
  }, [activeCouple]);

  // Debounced cloud push for couple isolated data
  useEffect(() => {
    if (!activeCouple) return;
    if (isSyncingRef.current) return;

    const cId = activeCouple.id;
    const delayDebounceFn = setTimeout(async () => {
      try {
        await saveCoupleState(cId, {
          events,
          universes,
          playedChoices,
          currentTimelineId
        });
      } catch (e) {
        console.warn("[CloudSync] Failed to push state:", e);
      }
    }, 1500);

    return () => clearTimeout(delayDebounceFn);
  }, [events, playedChoices, universes, currentTimelineId, activeCouple]);

  // Debounced push of users registries
  useEffect(() => {
    if (isSyncingRef.current) return;
    const delayDebounceFn = setTimeout(async () => {
      try {
        await saveCloudUsers(usersRegistry);
      } catch (e) {}
    }, 1000);
    return () => clearTimeout(delayDebounceFn);
  }, [usersRegistry]);

  useEffect(() => {
    if (isSyncingRef.current) return;
    const delayDebounceFn = setTimeout(async () => {
      try {
        await saveCloudCouples(couplesRegistry);
      } catch (e) {}
    }, 1000);
    return () => clearTimeout(delayDebounceFn);
  }, [couplesRegistry]);

  // Main system loader
  useEffect(() => {
    // 1. Load users registry & couples registry
    const savedUsers = localStorage.getItem('ifus_users_registry');
    let loadedUsers: IFUSUser[] = [];
    if (savedUsers) {
      try { loadedUsers = JSON.parse(savedUsers); } catch(e) { loadedUsers = []; }
    }
    setUsersRegistry(loadedUsers);

    const savedCouples = localStorage.getItem('ifus_couples_registry');
    let loadedCouples: IFUSCouple[] = [];
    if (savedCouples) {
      try { loadedCouples = JSON.parse(savedCouples); } catch(e) { loadedCouples = []; }
    }
    setCouplesRegistry(loadedCouples);

    // 2. Load active auth session
    const savedUser = localStorage.getItem('ifus_current_user');
    let loggedInUser: IFUSUser | null = null;
    if (savedUser) {
      try {
        loggedInUser = JSON.parse(savedUser);
        setCurrentUser(loggedInUser);
      } catch(e) { loggedInUser = null; }
    }

    const savedActiveCouple = localStorage.getItem('ifus_active_couple');
    let loggedInCouple: IFUSCouple | null = null;
    if (savedActiveCouple) {
      try {
        loggedInCouple = JSON.parse(savedActiveCouple);
        setActiveCouple(loggedInCouple);
      } catch(e) { loggedInCouple = null; }
    }

    // Determine target isolate workspace
    const targetCoupleId = loggedInCouple ? loggedInCouple.id : 'demo';

    // 3. Load events database for current workspace
    let loadedEvents = INITIAL_EVENTS;
    const savedEvents = localStorage.getItem(`ifus_events_${targetCoupleId}`);
    if (savedEvents) {
      try {
        loadedEvents = JSON.parse(savedEvents);
      } catch (e) {
        loadedEvents = INITIAL_EVENTS;
      }
    }
    setEvents(loadedEvents);

    // Set POV
    if (loggedInUser) {
      setPerspective(loggedInUser.perspective);
    } else {
      const savedPersp = localStorage.getItem('ifus_perspective');
      if (savedPersp) {
        setPerspective(savedPersp as Perspective);
      }
    }

    // Set gameMode
    const savedMode = localStorage.getItem('ifus_game_mode');
    if (savedMode === 'if' || savedMode === 'us') {
      setGameMode(savedMode);
    }

    // Load played choices for current workspace
    const savedPlayed = localStorage.getItem(`ifus_played_choices_${targetCoupleId}`);
    if (savedPlayed) {
      try {
        setPlayedChoices(JSON.parse(savedPlayed));
      } catch (e) {
        setPlayedChoices({});
      }
    } else {
      setPlayedChoices({});
    }

    // Load parallel universes list
    const savedUniverses = localStorage.getItem(`ifus_universes_${targetCoupleId}`);
    let loadedUniverses: TimelineUniverse[] = [];
    if (savedUniverses) {
      try {
        loadedUniverses = JSON.parse(savedUniverses);
      } catch (e) {
        loadedUniverses = [];
      }
    }
    if (loadedUniverses.length === 0) {
      loadedUniverses = [
        {
          id: 'main',
          name: '主世界线 (Base Timeline)',
          isUnlocked: true,
          createdAt: new Date().toISOString().split('T')[0],
          creatorPerspective: null
        }
      ];
      localStorage.setItem(`ifus_universes_${targetCoupleId}`, JSON.stringify(loadedUniverses));
    }
    setUniverses(loadedUniverses);

    const savedTimelineId = localStorage.getItem(`ifus_current_timeline_id_${targetCoupleId}`);
    if (savedTimelineId) {
      setCurrentTimelineId(savedTimelineId);
    } else {
      setCurrentTimelineId('main');
    }

    // Synchronize universe registry with events listing
    setTimeout(() => {
      syncUniversesOnStartup(loadedEvents, loadedUniverses, targetCoupleId);
    }, 100);

    // 4. Initialize cloud synchronization and status check
    const initCloudSync = async () => {
      const status = await getCloudStatus();
      setCloudStatus(status);
      
      const remote = await fetchGlobalState();
      if (remote) {
        isSyncingRef.current = true;
        
        let mergedUsers = [...loadedUsers];
        let usersUpdated = false;
        if (remote.usersRegistry && remote.usersRegistry.length > 0) {
          remote.usersRegistry.forEach(remoteU => {
            if (!mergedUsers.some(u => u.id === remoteU.id)) {
              mergedUsers.push(remoteU);
              usersUpdated = true;
            }
          });
        }
        
        let mergedCouples = [...loadedCouples];
        let couplesUpdated = false;
        if (remote.couplesRegistry && remote.couplesRegistry.length > 0) {
          remote.couplesRegistry.forEach(remoteC => {
            if (!mergedCouples.some(c => c.id === remoteC.id)) {
              mergedCouples.push(remoteC);
              couplesUpdated = true;
            }
          });
        }

        if (usersUpdated || mergedUsers.length > remote.usersRegistry.length) {
          setUsersRegistry(mergedUsers);
          localStorage.setItem('ifus_users_registry', JSON.stringify(mergedUsers));
          await saveCloudUsers(mergedUsers);
        } else if (remote.usersRegistry && remote.usersRegistry.length > 0) {
          setUsersRegistry(remote.usersRegistry);
          localStorage.setItem('ifus_users_registry', JSON.stringify(remote.usersRegistry));
        }

        if (couplesUpdated || mergedCouples.length > remote.couplesRegistry.length) {
          setCouplesRegistry(mergedCouples);
          localStorage.setItem('ifus_couples_registry', JSON.stringify(mergedCouples));
          await saveCloudCouples(mergedCouples);
        } else if (remote.couplesRegistry && remote.couplesRegistry.length > 0) {
          setCouplesRegistry(remote.couplesRegistry);
          localStorage.setItem('ifus_couples_registry', JSON.stringify(remote.couplesRegistry));
        }

        isSyncingRef.current = false;
      }

      // Live-sync active couple isolated documents on load
      if (loggedInCouple) {
        await syncGroupWithCloud(targetCoupleId);
      }
    };
    initCloudSync();
  }, []);

  // Reload isolated data when the user swaps couple context
  const loadCoupleIsolatedData = (coupleId: string, customPerspective: Perspective) => {
    // Events
    let loadedEvents = INITIAL_EVENTS;
    const savedEvents = localStorage.getItem(`ifus_events_${coupleId}`);
    if (savedEvents) {
      try { loadedEvents = JSON.parse(savedEvents); } catch (e) { loadedEvents = INITIAL_EVENTS; }
    }
    setEvents(loadedEvents);

    // Played Choices
    const savedPlayed = localStorage.getItem(`ifus_played_choices_${coupleId}`);
    let loadedPlayed = {};
    if (savedPlayed) {
      try { loadedPlayed = JSON.parse(savedPlayed); } catch(e) { loadedPlayed = {}; }
    }
    setPlayedChoices(loadedPlayed);

    // Parallel universes list
    const savedUniverses = localStorage.getItem(`ifus_universes_${coupleId}`);
    let loadedUniverses: TimelineUniverse[] = [];
    if (savedUniverses) {
      try { loadedUniverses = JSON.parse(savedUniverses); } catch (e) { loadedUniverses = []; }
    }
    if (loadedUniverses.length === 0) {
      loadedUniverses = [
        {
          id: 'main',
          name: '主世界线 (Base Timeline)',
          isUnlocked: true,
          createdAt: new Date().toISOString().split('T')[0],
          creatorPerspective: null
        }
      ];
      localStorage.setItem(`ifus_universes_${coupleId}`, JSON.stringify(loadedUniverses));
    }
    setUniverses(loadedUniverses);

    // Timeline ID
    const savedTimelineId = localStorage.getItem(`ifus_current_timeline_id_${coupleId}`);
    const finalTimelineId = savedTimelineId || 'main';
    setCurrentTimelineId(finalTimelineId);

    if (customPerspective) {
      setPerspective(customPerspective);
    }

    setTimeout(() => {
      syncUniversesOnStartup(loadedEvents, loadedUniverses, coupleId);
    }, 50);

    // Sync from the cloud dynamically on swap
    syncGroupWithCloud(coupleId);
  };

  const syncUniversesOnStartup = (allEvents: TimelineEvent[], allUniverses: TimelineUniverse[], cId?: string) => {
    const coupleId = cId || getCoupleId();
    let currentUniverses = [...allUniverses];
    if (currentUniverses.length === 0) {
      currentUniverses = [
        {
          id: 'main',
          name: '主世界线 (Base Timeline)',
          isUnlocked: true,
          createdAt: new Date().toISOString().split('T')[0],
          creatorPerspective: null
        }
      ];
    }

    let modifiedEvents = [...allEvents];
    let eventsModified = false;

    allEvents.forEach(evt => {
      const choices = [
        ...(evt.branches || []),
        ...(evt.branches_by_shixiaolv || []),
        ...(evt.branches_by_wuzhiqin || [])
      ];
      choices.forEach(cho => {
        if (cho.isUniversePortal && cho.portalTimelineId) {
          const existing = currentUniverses.find(u => u.id === cho.portalTimelineId);
          if (!existing) {
            currentUniverses.push({
              id: cho.portalTimelineId,
              name: cho.portalTimelineName || '平行时空 - 未命名时空',
              parentEventId: evt.id,
              parentChoiceId: cho.id,
              parentTimelineId: evt.timelineId || 'main',
              creatorPerspective: null,
              createdAt: new Date().toISOString().split('T')[0],
              isUnlocked: false
            });

            // Ensure first event bootstrapped
            const subEventsExist = allEvents.some(e => e.timelineId === cho.portalTimelineId);
            if (!subEventsExist) {
              const nextDay = new Date(new Date(evt.date).getTime() + 24 * 60 * 60 * 1000).toISOString().split('T')[0];
              const starterEvent: TimelineEvent = {
                id: `evt-sub-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
                date: nextDay,
                title: `${cho.portalTimelineName || '平行时空'} · 启航主线`,
                mainStory: `我们在《${evt.title}》中做出了全然不同的决定。命运的时空轨迹自此偏折，平行世界徐徐展开……请点击右下角 US 切换至【IF 编辑模式】，在下方规划此新维度的后续剧情吧！`,
                branches: [],
                stickyNotes: [],
                timelineId: cho.portalTimelineId
              };
              modifiedEvents.push(starterEvent);
              eventsModified = true;
            }
          }
        }
      });
    });

    setUniverses(currentUniverses);
    localStorage.setItem(`ifus_universes_${coupleId}`, JSON.stringify(currentUniverses));

    if (eventsModified) {
      setEvents(modifiedEvents);
      localStorage.setItem(`ifus_events_${coupleId}`, JSON.stringify(modifiedEvents));
    }
  };

  const syncUniversesWithEvents = (allEventsList: TimelineEvent[]) => {
    const coupleId = getCoupleId();
    let currentUniverses: TimelineUniverse[] = [];
    const saved = localStorage.getItem(`ifus_universes_${coupleId}`);
    if (saved) {
      try {
        currentUniverses = JSON.parse(saved);
      } catch (e) {
        currentUniverses = [];
      }
    }
    if (!currentUniverses.some(u => u.id === 'main')) {
      currentUniverses.push({
        id: 'main',
        name: '主世界线 (Base Timeline)',
        isUnlocked: true,
        createdAt: new Date().toISOString().split('T')[0],
        creatorPerspective: null
      });
    }

    let modifiedEvents = [...allEventsList];
    let eventsModified = false;

    allEventsList.forEach(evt => {
      const choices = [
        ...(evt.branches || []),
        ...(evt.branches_by_shixiaolv || []),
        ...(evt.branches_by_wuzhiqin || [])
      ];
      choices.forEach(cho => {
        if (cho.isUniversePortal && cho.portalTimelineId) {
          const existing = currentUniverses.find(u => u.id === cho.portalTimelineId);
          if (!existing) {
            currentUniverses.push({
              id: cho.portalTimelineId,
              name: cho.portalTimelineName || '平行时空 - 未命名时空',
              parentEventId: evt.id,
              parentChoiceId: cho.id,
              parentTimelineId: evt.timelineId || 'main',
              creatorPerspective: perspective,
              createdAt: new Date().toISOString().split('T')[0],
              isUnlocked: false
            });

            const subEventsExist = allEventsList.some(e => e.timelineId === cho.portalTimelineId);
            if (!subEventsExist) {
              const nextDay = new Date(new Date(evt.date).getTime() + 24 * 60 * 60 * 1000).toISOString().split('T')[0];
              const starterEvent: TimelineEvent = {
                id: `evt-sub-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
                date: nextDay,
                title: `${cho.portalTimelineName || '平行时空'} · 启航主线`,
                mainStory: `我们在《${evt.title}》中做出了全然不同的决定。命运的时空轨迹自此偏折，平行世界徐徐展开……请点击右下角 US 切换至【IF 编辑模式】，在下方规划此新维度的后续剧情吧！`,
                branches: [],
                stickyNotes: [],
                timelineId: cho.portalTimelineId
              };
              modifiedEvents.push(starterEvent);
              eventsModified = true;
            }
          } else {
            if (cho.portalTimelineName && existing.name !== cho.portalTimelineName) {
              existing.name = cho.portalTimelineName;
            }
          }
        }
      });
    });

    setUniverses(currentUniverses);
    localStorage.setItem(`ifus_universes_${coupleId}`, JSON.stringify(currentUniverses));

    if (eventsModified) {
      setEvents(modifiedEvents);
      localStorage.setItem(`ifus_events_${coupleId}`, JSON.stringify(modifiedEvents));
    }
  };

  const saveEventsToStorage = (updatedEvents: TimelineEvent[]) => {
    const coupleId = getCoupleId();
    setEvents(updatedEvents);
    localStorage.setItem(`ifus_events_${coupleId}`, JSON.stringify(updatedEvents));
  };

  const handleSetPerspective = (p: Perspective) => {
    setPerspective(p);
    if (p) {
      localStorage.setItem('ifus_perspective', p);
      showToast(`已选择视角: ${p}`);
      setCurrentScreen('timeline');
    } else {
      localStorage.removeItem('ifus_perspective');
      setLandingStage('welcome');
    }
  };

  // Auth registry utilities
  const handleRegisterUser = (e: React.FormEvent) => {
    e.preventDefault();
    if (!authUsername.trim() || !authPassword) {
      showToast('⚠️ 用户名和密码不能为空');
      return;
    }
    const usernameNorm = authUsername.trim();
    if (usersRegistry.some(u => u.username.toLowerCase() === usernameNorm.toLowerCase())) {
      showToast('⚠️ 该用户名已被注册');
      return;
    }

    const newUserId = 'IFUS-' + Math.random().toString(36).substr(2, 4).toUpperCase();
    const newUser: IFUSUser = {
      id: newUserId,
      username: usernameNorm,
      password: authPassword,
      perspective: authPerspective,
      coupleId: null
    };

    const updatedRegistry = [...usersRegistry, newUser];
    setUsersRegistry(updatedRegistry);
    localStorage.setItem('ifus_users_registry', JSON.stringify(updatedRegistry));

    // Log the registered user in immediately
    setCurrentUser(newUser);
    localStorage.setItem('ifus_current_user', JSON.stringify(newUser));
    showToast(`🎉 成员注册成功！获得了 IFUS ID: ${newUserId}`);
    setAuthUsername('');
    setAuthPassword('');
    setLandingStage('auth_choice');
  };

  const handleLoginUser = (e: React.FormEvent) => {
    e.preventDefault();
    if (!authUsername.trim() || !authPassword) {
      showToast('⚠️ 请填写用户名和密码');
      return;
    }
    const usernameNorm = authUsername.trim();
    const matched = usersRegistry.find(u => u.username.toLowerCase() === usernameNorm.toLowerCase() && u.password === authPassword);
    if (!matched) {
      showToast('❌ 用户名或密码错误');
      return;
    }

    setCurrentUser(matched);
    localStorage.setItem('ifus_current_user', JSON.stringify(matched));

    const matchedCouple = couplesRegistry.find(c => (c.partner1Id === matched.id || c.partner2Id === matched.id) && c.status === 'active');
    if (matchedCouple) {
      setActiveCouple(matchedCouple);
      localStorage.setItem('ifus_active_couple', JSON.stringify(matchedCouple));
      loadCoupleIsolatedData(matchedCouple.id, matched.perspective);
      showToast(`💖 二人时空已重合，欢迎回来: ${matched.username}`);
    } else {
      setLandingStage('auth_choice');
      setPerspective(matched.perspective);
      showToast(`🔓 登录成功！欢迎来到绑定中心: ${matched.username}`);
    }

    setAuthUsername('');
    setAuthPassword('');
  };

  const handlePartnerBind = () => {
    if (!currentUser) return;
    const partnerIdNorm = partnerInviteId.trim().toUpperCase();
    if (!partnerIdNorm) {
      showToast('⚠️ 请先输入您伴侣的 IFUS ID');
      return;
    }
    if (partnerIdNorm === currentUser.id) {
      showToast('⚠️ 不能与您自己进行情侣绑定哦');
      return;
    }

    const partnerUser = usersRegistry.find(u => u.id === partnerIdNorm);
    if (!partnerUser) {
      showToast('❌ 未找到该 ID 对应的玩家，请核对是否输入正确或对方是否已注册。');
      return;
    }

    // Check if the partner is already coupled
    if (partnerUser.coupleId) {
      showToast('⚠️ 此玩家已经与其他用户绑定了时空裂痕');
      return;
    }

    // Avoid duplicate draft invitations
    const alreadyInvited = couplesRegistry.some(c => 
      c.partner1Id === currentUser.id && c.partner2Id === partnerUser.id && c.status === 'pending'
    );
    if (alreadyInvited) {
      showToast('💌 已经向该 ID 发送了绑定请求，请提醒对方登录接受。');
      return;
    }

    const newCoupleId = 'COUPLE-' + Math.random().toString(36).substr(2, 5).toUpperCase();
    const newCouple: IFUSCouple = {
      id: newCoupleId,
      partner1Id: currentUser.id,
      partner2Id: partnerUser.id,
      partner1Perspective: currentUser.perspective || '失效率',
      partner2Perspective: partnerUser.perspective || (currentUser.perspective === '失效率' ? '五指琴' : '失效率'),
      status: 'pending'
    };

    const updatedCouples = [newCouple, ...couplesRegistry];
    setCouplesRegistry(updatedCouples);
    localStorage.setItem('ifus_couples_registry', JSON.stringify(updatedCouples));
    showToast('💌 绑定请求成功发送！请等待对方登录确认。');
    setPartnerInviteId('');
  };

  const handleAcceptInvite = (couple: IFUSCouple) => {
    if (!currentUser) return;
    
    // Assign perspective safely so that they are complementary
    const p1 = usersRegistry.find(u => u.id === couple.partner1Id);
    let p2Perspective: '失效率' | '五指琴' = '五指琴';
    if (p1 && p1.perspective) {
      p2Perspective = p1.perspective === '失效率' ? '五指琴' : '失效率';
    }

    // Set updated values
    couple.status = 'active';
    couple.partner2Perspective = p2Perspective;

    currentUser.coupleId = couple.id;
    currentUser.perspective = p2Perspective;

    const partnerObj = usersRegistry.find(u => u.id === couple.partner1Id);
    if (partnerObj) {
      partnerObj.coupleId = couple.id;
    }

    // Save databases
    localStorage.setItem('ifus_users_registry', JSON.stringify(usersRegistry));
    localStorage.setItem('ifus_couples_registry', JSON.stringify(couplesRegistry));
    
    setCurrentUser({ ...currentUser });
    localStorage.setItem('ifus_current_user', JSON.stringify(currentUser));

    setActiveCouple(couple);
    localStorage.setItem('ifus_active_couple', JSON.stringify(couple));

    loadCoupleIsolatedData(couple.id, p2Perspective);
    showToast('🎉 时空交织成功！你们的专属 IFUS 多重宇宙宇宙已揭开帷幕！');
  };

  const handleLogout = () => {
    localStorage.removeItem('ifus_current_user');
    localStorage.removeItem('ifus_active_couple');
    localStorage.removeItem('ifus_perspective');
    setCurrentUser(null);
    setActiveCouple(null);
    setPerspective(null);
    setLandingStage('welcome');
    setSelectedEventId(null);
    setCurrentScreen('timeline');
    showToast('👋 已退出当前账号');
  };

  // single player tester helper
  const handleOnetapCoupleSetup = () => {
    const coupleId = 'COUPLE-TEST';
    const u1Id = 'IFUS-TEST1';
    const u2Id = 'IFUS-TEST2';

    const testUser1: IFUSUser = {
      id: u1Id,
      username: '失效率',
      password: '123',
      perspective: '失效率',
      coupleId: coupleId
    };

    const testUser2: IFUSUser = {
      id: u2Id,
      username: '五指琴',
      password: '123',
      perspective: '五指琴',
      coupleId: coupleId
    };

    const testCouple: IFUSCouple = {
      id: coupleId,
      partner1Id: u1Id,
      partner2Id: u2Id,
      partner1Perspective: '失效率',
      partner2Perspective: '五指琴',
      status: 'active'
    };

    const updatedUsersRegistry = usersRegistry.filter(u => u.id !== u1Id && u.id !== u2Id).concat(testUser1, testUser2);
    setUsersRegistry(updatedUsersRegistry);
    localStorage.setItem('ifus_users_registry', JSON.stringify(updatedUsersRegistry));

    const updatedCouplesRegistry = couplesRegistry.filter(c => c.id !== coupleId).concat(testCouple);
    setCouplesRegistry(updatedCouplesRegistry);
    localStorage.setItem('ifus_couples_registry', JSON.stringify(updatedCouplesRegistry));

    // Sign in u1 (失效率)
    setCurrentUser(testUser1);
    localStorage.setItem('ifus_current_user', JSON.stringify(testUser1));

    setActiveCouple(testCouple);
    localStorage.setItem('ifus_active_couple', JSON.stringify(testCouple));

    setPerspective('失效率');
    localStorage.setItem('ifus_perspective', '失效率');

    loadCoupleIsolatedData(coupleId, '失效率');
    showToast('🎉 已为您一键创角并完成双人关系挂载！已解锁双人 perspective 视角隔离玩法！');
  };

  const stats: LeaderboardStats = {
    shixiaolvScore: 0,
    wuzhiqinScore: 0,
    shixiaolvExploredCount: 0,
    wuzhiqinExploredCount: 0,
    shixiaolvExploredPct: 0,
    wuzhiqinExploredPct: 0
  };

  let shixiaolvTotalChoicesCount = 0;
  let wuzhiqinTotalChoicesCount = 0;

  events.forEach((evt) => {
    // 失效率 plays what 五指琴 edits
    const sxlBranches = evt.branches_by_wuzhiqin !== undefined ? evt.branches_by_wuzhiqin : (evt.branches || []);
    if (sxlBranches.length > 0) {
      shixiaolvTotalChoicesCount += 1;
    }
    const slKey = `失效率-${evt.id}`;
    if (playedChoices[slKey]) {
      const choiceId = playedChoices[slKey];
      const foundChoice = sxlBranches.find((b) => b.id === choiceId);
      if (foundChoice) {
        stats.shixiaolvScore += foundChoice.points;
        stats.shixiaolvExploredCount += 1;
      }
    }

    // 五指琴 plays what 失效率 edits
    const wzqBranches = evt.branches_by_shixiaolv !== undefined ? evt.branches_by_shixiaolv : (evt.branches || []);
    if (wzqBranches.length > 0) {
      wuzhiqinTotalChoicesCount += 1;
    }
    const wqKey = `五指琴-${evt.id}`;
    if (playedChoices[wqKey]) {
      const choiceId = playedChoices[wqKey];
      const foundChoice = wzqBranches.find((b) => b.id === choiceId);
      if (foundChoice) {
        stats.wuzhiqinScore += foundChoice.points;
        stats.wuzhiqinExploredCount += 1;
      }
    }
  });

  stats.shixiaolvExploredPct = shixiaolvTotalChoicesCount > 0 
    ? Math.round((stats.shixiaolvExploredCount / shixiaolvTotalChoicesCount) * 100) 
    : 0;
  stats.wuzhiqinExploredPct = wuzhiqinTotalChoicesCount > 0 
    ? Math.round((stats.wuzhiqinExploredCount / wuzhiqinTotalChoicesCount) * 100) 
    : 0;

  const handleAddEvent = (date: string, title: string, story: string) => {
    const exists = events.some(e => e.date === date && (e.timelineId || 'main') === currentTimelineId);
    if (exists) {
      showToast(`该日期在当前时空中已录入`);
      return;
    }

    const newEvent: TimelineEvent = {
      id: `evt-${Date.now()}`,
      date,
      title,
      mainStory: story,
      branches: [],
      stickyNotes: [],
      timelineId: currentTimelineId
    };

    const updated = [...events, newEvent];
    saveEventsToStorage(updated);
    setSelectedEventId(newEvent.id);
    showToast(`成功新增日期`);
  };

  const handleUpdateEvent = (updatedEvent: TimelineEvent) => {
    const updated = events.map(e => e.id === updatedEvent.id ? updatedEvent : e);
    saveEventsToStorage(updated);
    syncUniversesWithEvents(updated);
    showToast(`存档保存成功`);
  };

  const handleDeleteEvent = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setDeleteDialogEventId(id);
  };

  const handleSelectOption = (eventId: string, choice: Choice) => {
    if (!perspective) return;
    const key = `${perspective}-${eventId}`;
    const coupleId = getCoupleId();
    
    setPlayedChoices((prev) => {
      const updated = { ...prev, [key]: choice.id };
      localStorage.setItem(`ifus_played_choices_${coupleId}`, JSON.stringify(updated));
      return updated;
    });

    if (choice.isGameOver) {
      setActiveGameOverState({ eventId, choice });
    } else if (choice.isFastSpeed) {
      setActiveFastSpeedState({ eventId, choice });
      setAcknowledgedFastSpeed((prev) => ({
        ...prev,
        [key]: false
      }));
    } else if (choice.isUniversePortal && choice.portalTimelineId) {
      // Mark timeline universe as unlocked and persist
      const updatedUniverses = universes.map(u => {
        if (u.id === choice.portalTimelineId) {
          return { ...u, isUnlocked: true };
        }
        return u;
      });
      setUniverses(updatedUniverses);
      localStorage.setItem(`ifus_universes_${coupleId}`, JSON.stringify(updatedUniverses));
      setActivePortalState({ eventId, choice });
    }

    showToast(`心动加分: ${choice.points > 0 ? '+' : ''}${choice.points}`);
  };

  const handleResetSelection = (eventId: string) => {
    if (!perspective) return;
    const key = `${perspective}-${eventId}`;
    const coupleId = getCoupleId();

    setPlayedChoices((prev) => {
      const updated = { ...prev };
      delete updated[key];
      localStorage.setItem(`ifus_played_choices_${coupleId}`, JSON.stringify(updated));
      return updated;
    });

    setAcknowledgedFastSpeed((prev) => {
      const updated = { ...prev };
      delete updated[key];
      return updated;
    });

    showToast(`已重置本项选择，积分已重置清零`);
  };

  const handleAddNote = (eventId: string, content: string, color: string, image?: string) => {
    if (!perspective) return;
    const newNote: StickyNote = {
      id: `note-${Date.now()}`,
      author: perspective,
      content,
      timestamp: new Date().toISOString().replace('T', ' ').slice(0, 16),
      color,
      image
    };

    const updated = events.map(evt => {
      if (evt.id === eventId) {
        return {
          ...evt,
          stickyNotes: [...(evt.stickyNotes || []), newNote]
        };
      }
      return evt;
    });

    saveEventsToStorage(updated);
    showToast(`留言贴黏成功`);
  };

  const handleDeleteNote = (eventId: string, noteId: string) => {
    const updated = events.map(evt => {
      if (evt.id === eventId) {
        return {
          ...evt,
          stickyNotes: (evt.stickyNotes || []).filter(n => n.id !== noteId)
        };
      }
      return evt;
    });

    saveEventsToStorage(updated);
    showToast(`已删除留言`);
  };

  const handleExportData = () => {
    const dataStr = JSON.stringify({ events, playedChoices }, null, 2);
    const dataUri = 'data:application/json;charset=utf-8,'+ encodeURIComponent(dataStr);
    const exportFileDefaultName = `love_record_${new Date().toISOString().slice(0, 10)}.json`;
    
    const linkElement = document.createElement('a');
    linkElement.setAttribute('href', dataUri);
    linkElement.setAttribute('download', exportFileDefaultName);
    linkElement.click();

    showToast('恋爱数据已打包导出');
  };

  const handleImportData = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const parsed = JSON.parse(event.target?.result as string);
        if (parsed.events && Array.isArray(parsed.events)) {
          saveEventsToStorage(parsed.events);
          if (parsed.playedChoices) {
            const coupleId = getCoupleId();
            setPlayedChoices(parsed.playedChoices);
            localStorage.setItem(`ifus_played_choices_${coupleId}`, JSON.stringify(parsed.playedChoices));
          }
          showToast('成功导入');
        } else {
          showToast('导入失败：档案数据格式不正确');
        }
      } catch (err) {
        showToast('读取文档失败');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const showToast = (message: string) => {
    const id = `${Date.now()}-${Math.random()}`;
    setToasts((prev) => [...prev, { id, message }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3000);
  };

  const sortedEventsList = [...events]
    .filter(e => (e.timelineId || 'main') === currentTimelineId)
    .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

  // Find any active FastSpeed bypass target IDs for the current perspective
  const bypassedEventIdsByFastSpeed = new Set<string>();
  if (perspective) {
    sortedEventsList.forEach(evt => {
      const key = `${perspective}-${evt.id}`;
      const playedId = playedChoices[key];
      if (playedId) {
        const choiceOnEvent = evt.branches?.find(b => b.id === playedId);
        if (choiceOnEvent?.isFastSpeed && choiceOnEvent.fastSpeedTargetEventId) {
          const currIdx = sortedEventsList.findIndex(e => e.id === evt.id);
          const targetIdx = sortedEventsList.findIndex(e => e.id === choiceOnEvent.fastSpeedTargetEventId);
          if (currIdx !== -1 && targetIdx !== -1 && targetIdx > currIdx) {
            for (let k = currIdx + 1; k <= targetIdx; k++) {
              bypassedEventIdsByFastSpeed.add(sortedEventsList[k].id);
            }
          }
        }
      }
    });
  }

  // Determine locked event IDs Map
  const lockedEventIds = new Set<string>();
  let hasEncounteredLock = false;

  if (perspective && gameMode !== 'if') {
    for (let i = 1; i < sortedEventsList.length; i++) {
      const precedingEvent = sortedEventsList[i - 1];
      const precedingKey = `${perspective}-${precedingEvent.id}`;
      const precedingPlayedChoiceId = playedChoices[precedingKey];
      
      const precedingChoice = precedingEvent.branches?.find(b => b.id === precedingPlayedChoiceId);
      const isPrecedingSuccess = !!precedingPlayedChoiceId && !precedingChoice?.isGameOver;

      if (!isPrecedingSuccess || hasEncounteredLock) {
        if (bypassedEventIdsByFastSpeed.has(sortedEventsList[i].id)) {
          // Bypassed! Leave unlocked
        } else {
          lockedEventIds.add(sortedEventsList[i].id);
          hasEncounteredLock = true;
        }
      }
    }
  }

  // Intercept event selection to prevent entering locked dates
  const handleSelectEventChecked = (id: string) => {
    if (gameMode !== 'if' && lockedEventIds.has(id)) {
      showToast("🔒 下一个回忆尚未解锁！请按时间顺序通关前面的关卡，并在设计支线时避开 GameOver 结局。");
      return;
    }
    setSelectedEventId(id);
    setCurrentScreen('detail');
  };

  // Auto-selected unlocked fallback on perspective updates
  useEffect(() => {
    if (perspective && events.length > 0) {
      const sorted = [...events].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
      
      const fastBypasses = new Set<string>();
      sorted.forEach(evt => {
        const key = `${perspective}-${evt.id}`;
        const playedId = playedChoices[key];
        if (playedId) {
          const cho = evt.branches?.find(b => b.id === playedId);
          if (cho?.isFastSpeed && cho.fastSpeedTargetEventId) {
            const currIdx = sorted.findIndex(e => e.id === evt.id);
            const targetIdx = sorted.findIndex(e => e.id === cho.fastSpeedTargetEventId);
            if (currIdx !== -1 && targetIdx !== -1 && targetIdx > currIdx) {
              for (let k = currIdx + 1; k <= targetIdx; k++) {
                fastBypasses.add(sorted[k].id);
              }
            }
          }
        }
      });

      const locks = new Set<string>();
      let hasLock = false;
      for (let i = 1; i < sorted.length; i++) {
        const prec = sorted[i-1];
        const key = `${perspective}-${prec.id}`;
        const playedId = playedChoices[key];
        const cho = prec.branches?.find(b => b.id === playedId);
        const isSuccess = !!playedId && !cho?.isGameOver;
        if (!isSuccess || hasLock) {
          if (!fastBypasses.has(sorted[i].id)) {
            locks.add(sorted[i].id);
            hasLock = true;
          }
        }
      }

      if (!selectedEventId || locks.has(selectedEventId)) {
        const firstUnlocked = sorted.find(e => !locks.has(e.id));
        if (firstUnlocked) {
          setSelectedEventId(firstUnlocked.id);
        }
      }
    }
  }, [perspective, events, playedChoices]);

  const activeEvent = events.find(e => e.id === selectedEventId) || events[0];

  const currentPlayedChoice = (() => {
    if (!perspective || !activeEvent) return null;
    const key = `${perspective}-${activeEvent.id}`;
    const choiceId = playedChoices[key];
    if (!choiceId) return null;
    return activeEvent.branches?.find(b => b.id === choiceId) || null;
  })();

  const isCurrentGameOverTriggered = !!currentPlayedChoice?.isGameOver;

  const isCurrentFastSpeedTriggered = !!currentPlayedChoice?.isFastSpeed && 
    !acknowledgedFastSpeed[`${perspective}-${activeEvent?.id}`];

  return (
    <div className="min-h-screen bg-[#FAF8F5] text-stone-800 font-sans selection:bg-stone-200 selection:text-stone-900 pb-12">
      <div className="fixed bottom-6 right-6 z-50 flex flex-col gap-2 max-w-sm pointer-events-none">
        <AnimatePresence>
          {toasts.map((t) => (
            <motion.div
              key={t.id}
              initial={{ opacity: 0, y: 15, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0 }}
              className="p-3 px-4 rounded-xl shadow-md border border-stone-200 bg-white leading-relaxed text-xs font-semibold text-stone-700 pointer-events-auto"
            >
              <span>{t.message}</span>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      <AnimatePresence mode="wait">
        {!currentUser ? (
          landingStage === 'welcome' ? (
            <motion.div
              key="welcome-splash"
              initial={{ opacity: 1 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setLandingStage('auth')}
              className="fixed inset-0 z-[120] bg-gradient-to-br from-[#FAF8F5] via-[#FCFAF6] to-[#F5F2EC] border-none flex flex-col items-center justify-center p-6 text-center select-none cursor-pointer text-stone-850 overflow-hidden"
            >
              {/* Cosmic background glows */}
              <div className="absolute -top-40 w-96 h-96 bg-purple-200/40 blur-3xl rounded-full pointer-events-none" />
              <div className="absolute -bottom-40 w-96 h-96 bg-emerald-200/40 blur-3xl rounded-full pointer-events-none" />

              <div className="space-y-4 max-w-lg">
                <motion.h1
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ duration: 1.0, ease: "easeOut" }}
                  className="text-4xl sm:text-5xl font-black tracking-tight text-stone-900"
                >
                  Welcome to IFUS
                </motion.h1>
                <motion.p
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 1.0, delay: 0.3, ease: "easeOut" }}
                  className="text-xs sm:text-sm font-semibold tracking-wide text-stone-500 max-w-sm mx-auto leading-relaxed border-t border-stone-200/80 pt-4"
                >
                  A place where couples can create their unique parallel universe
                </motion.p>
                
                {/* Breathing hint */}
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: [0.35, 0.75, 0.35] }}
                  transition={{ repeat: Infinity, duration: 3, delay: 0.6 }}
                  className="pt-16 text-[9px] font-mono tracking-widest text-[#8c7a6e] uppercase space-y-1.5"
                >
                  <div>—— 点击屏幕任意位置进入平行世界线 ——</div>
                  <div className="text-[8px] opacity-70">Click anywhere to enter</div>
                </motion.div>
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="auth-portal"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex flex-col items-center justify-center min-h-screen px-4 py-12 bg-gradient-to-br from-[#FAF8F5] via-[#FCFAF6] to-[#F5F2EC] w-full"
            >
              <motion.div
                initial={{ opacity: 0, scale: 0.98, y: 15 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                className="max-w-md w-full space-y-8 bg-white p-8 sm:p-10 rounded-[32px] border border-stone-200 shadow-xl relative overflow-hidden"
              >
                <div className="absolute -top-12 -left-12 w-32 h-32 bg-stone-100/50 blur-3xl rounded-full" />
                
                <div className="text-center space-y-1.5">
                  <h2 className="text-4xl font-extrabold text-stone-900 tracking-wider">
                    IFUS
                  </h2>
                  <p className="text-[10px] tracking-[0.25em] font-mono text-stone-500 uppercase font-bold pl-[0.25em]">
                    side story
                  </p>
                  <p className="text-[11px] text-stone-400 mt-2">
                    配偶专属的恋爱多重宇宙空间
                  </p>
                  <div className="w-12 h-[2px] bg-stone-300 mx-auto mt-4" />
                </div>

                {/* Toggle controls */}
                <div className="flex bg-stone-100 p-1 rounded-xl border border-stone-200/80">
                  <button
                    type="button"
                    onClick={() => setAuthMode('login')}
                    className={`flex-1 text-center py-2 text-xs font-bold rounded-lg transition-all ${
                      authMode === 'login' ? 'bg-white text-stone-850 shadow' : 'text-stone-500 hover:text-stone-800'
                    }`}
                  >
                    安全登录 / Sign In
                  </button>
                  <button
                    type="button"
                    onClick={() => setAuthMode('register')}
                    className={`flex-1 text-center py-2 text-xs font-bold rounded-lg transition-all ${
                      authMode === 'register' ? 'bg-white text-stone-850 shadow' : 'text-stone-500 hover:text-stone-800'
                    }`}
                  >
                    注册新账号 / Sign Up
                  </button>
                </div>

                {/* Form container */}
                <form onSubmit={authMode === 'login' ? handleLoginUser : handleRegisterUser} className="space-y-4">
                  <div className="space-y-1.5">
                    <label className="text-[11px] font-bold text-stone-500 uppercase tracking-wider block">用户名 (Username):</label>
                    <input
                      type="text"
                      value={authUsername}
                      onChange={(e) => setAuthUsername(e.target.value)}
                      placeholder="输入用户名"
                      className="w-full bg-stone-50 border border-stone-200 rounded-xl px-4 py-2.5 text-xs text-stone-850 focus:outline-none focus:border-stone-400 focus:bg-white transition-all font-semibold"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex justify-between items-center">
                      <label className="text-[11px] font-bold text-stone-500 uppercase tracking-wider block">密码 (Password):</label>
                      {authMode === 'login' && (
                        <button
                          type="button"
                          onClick={() => {
                            if (!authUsername.trim()) {
                              showToast('⚠️ 请先在上方“用户名”框中输入要找回的用户名');
                              return;
                            }
                            const matched = usersRegistry.find(u => u.username.toLowerCase() === authUsername.trim().toLowerCase());
                            if (matched) {
                              showToast(`🔑 密码找回成功！密码为: ${matched.password}`);
                            } else {
                              showToast('❌ 该用户名尚未注册，请核对。');
                            }
                          }}
                          className="text-[10px] text-[#8c7a6e] hover:text-stone-800 font-bold cursor-pointer underline underline-offset-2"
                        >
                          找回密码
                        </button>
                      )}
                    </div>
                    <input
                      type="password"
                      value={authPassword}
                      onChange={(e) => setAuthPassword(e.target.value)}
                      placeholder="密 码"
                      className="w-full bg-stone-50 border border-stone-200 rounded-xl px-4 py-2.5 text-xs text-stone-850 focus:outline-none focus:border-stone-400 focus:bg-white transition-all font-semibold"
                    />
                  </div>

                  <button
                    type="submit"
                    className="w-full bg-stone-900 hover:bg-stone-950 text-white rounded-xl py-3 text-xs font-extrabold shadow-md hover:shadow-lg transition-all cursor-pointer select-none text-center block"
                  >
                    {authMode === 'login' ? '安全登录进入' : '完成注册并登录'}
                  </button>
                </form>

                {/* Express Testing Quick Pass */}
                <div className="pt-2 border-t border-stone-100">
                  <button
                    type="button"
                    onClick={handleOnetapCoupleSetup}
                    className="w-full py-2.5 rounded-xl border border-dashed border-stone-300 hover:border-stone-600 bg-stone-50 text-stone-700 text-[11px] font-bold transition-all hover:bg-stone-100 flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-yellow-600 animate-pulse" />
                    <span>🧪 极速测试通道 (一键双人绑定解锁)</span>
                  </button>
                  <p className="text-[10px] text-stone-400 text-center mt-1.5 leading-relaxed px-1">
                    无需切换多浏览器，一键在此机器上自动完成失效率与五指琴的角色挂载与配合，快速体验完整的双向叙事和积分穿梭机制！
                  </p>
                </div>
              </motion.div>
            </motion.div>
          )
        ) : !activeCouple ? (
          <motion.div
            key="couple-binding-hub"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="flex flex-col items-center justify-center min-h-screen px-4 py-12 bg-gradient-to-br from-[#FAF8F5] via-[#FCFAF6] to-[#F5F2EC] w-full"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.98, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              className="max-w-lg w-full bg-white p-8 sm:p-10 rounded-[32px] border border-stone-200 shadow-xl relative overflow-hidden space-y-6"
            >
              <div className="absolute -top-12 -left-12 w-32 h-32 bg-stone-100/50 blur-3xl rounded-full" />
              
              <div className="flex items-center justify-between border-b border-stone-100 pb-4">
                <div>
                  <h2 className="text-xl font-extrabold text-stone-900">🔗 绑定中心</h2>
                  <p className="text-xs text-stone-500 font-medium">IFUS universe</p>
                </div>
                <button
                  onClick={handleLogout}
                  className="text-stone-450 hover:text-stone-800 p-2 hover:bg-stone-100 rounded-lg transition-colors cursor-pointer"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>

              {/* My Profile */}
              <div className="bg-stone-50 border border-stone-200/80 rounded-2xl p-5 space-y-3 relative">
                <span className="absolute right-4 top-4 text-[10px] font-black uppercase text-stone-400 bg-stone-200/50 px-2 py-0.5 rounded-md">
                  当前状态: 待重合
                </span>
                <span className="text-[10px] uppercase font-black tracking-widest text-[#8c7a6e]/90 block">—— 您的时空定位准考证 ——</span>
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-purple-600 text-white font-extrabold flex items-center justify-center">
                    {currentUser.username[0].toUpperCase()}
                  </div>
                  <div>
                    <div className="text-sm font-extrabold text-stone-800">
                      用户名: {currentUser.username}
                    </div>
                    <div className="text-xs text-stone-500 font-semibold flex items-center gap-1 mt-0.5">
                      角色设定视角: 
                      <span className="text-purple-700 font-extrabold bg-white border border-stone-200 px-1.5 py-0.5 rounded text-[10px]">
                        {currentUser.username}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between bg-white border border-stone-200 p-2 px-3.5 rounded-xl mt-3">
                  <div className="text-[11px] text-stone-500 font-bold">
                    我的唯一坐标 ID (IFUS ID):
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="font-mono text-xs font-black text-stone-800 bg-stone-100 px-2 py-0.5 rounded border border-stone-200">
                      {currentUser.id}
                    </span>
                    <button
                      onClick={() => {
                        navigator.clipboard.writeText(currentUser.id);
                        showToast('📋 ID 已复制到剪贴板！');
                      }}
                      className="text-[10px] font-bold text-stone-500 hover:text-stone-800 bg-stone-100 hover:bg-stone-200 px-1.5 py-1.5 rounded-md transition-colors cursor-pointer"
                    >
                      复制
                    </button>
                  </div>
                </div>
              </div>

              {/* Binding requests sender */}
              <div className="border-t border-stone-100 pt-4 space-y-3">
                <label className="text-[11px] font-bold text-stone-500 uppercase tracking-wider block">💌 发起时空校准绑定</label>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={partnerInviteId}
                    onChange={(e) => setPartnerInviteId(e.target.value)}
                    placeholder="输入伴侣的时空 ID (例如: IFUS-ABCD)"
                    className="flex-1 bg-stone-50 border border-stone-200 rounded-xl px-4 py-2.5 text-xs text-stone-800 focus:outline-none focus:border-stone-400 focus:bg-white transition-all font-mono font-bold"
                  />
                  <button
                    onClick={handlePartnerBind}
                    className="bg-stone-850 hover:bg-stone-950 text-white px-5 py-2.5 rounded-xl text-xs font-extrabold shadow transform active:translate-y-0.5 transition-all cursor-pointer"
                  >
                    发送邀请
                  </button>
                </div>
                <p className="text-[10px] text-stone-400 leading-relaxed pl-1">
                  * 成功校准绑定后，您伴侣在此注册的视角将与您共享同一个 "IFUS 恋爱主多重宇宙"。你们设计的情节、贴纸留言和卡片探索率将完全对齐、互相可见。
                </p>
              </div>

              {/* Pending Invites list */}
              {couplesRegistry.some(c => c.partner2Id === currentUser.id && c.status === 'pending') && (
                <div className="border-t border-stone-100 pt-4 space-y-3">
                  <label className="text-[11px] font-bold text-stone-500 uppercase tracking-wider block">📬 收到的绑定邀请 ({couplesRegistry.filter(c => c.partner2Id === currentUser.id && c.status === 'pending').length})</label>
                  <div className="space-y-2">
                    {couplesRegistry
                      .filter(c => c.partner2Id === currentUser.id && c.status === 'pending')
                      .map(couple => {
                        const inviter = usersRegistry.find(u => u.id === couple.partner1Id);
                        return (
                          <div key={couple.id} className="flex items-center justify-between bg-stone-50 border border-stone-200 rounded-xl p-3.5">
                            <div>
                              <div className="text-xs font-extrabold text-stone-800">
                                来自 💖 {inviter?.username || '神秘旅人'} 的时空邀请
                              </div>
                              <div className="text-[10px] text-stone-500 mt-0.5">
                                对方绑定视角为: <span className="font-bold">{inviter?.perspective}</span>。您的视角将自动契合为 complementary 伴侣。
                              </div>
                            </div>
                            <button
                              onClick={() => handleAcceptInvite(couple)}
                              className="bg-purple-750 hover:bg-purple-800 text-white text-[11px] font-bold px-3.5 py-1.5 rounded-lg shadow-sm transition-colors cursor-pointer flex items-center gap-1 animate-bounce"
                            >
                              <UserCheck className="w-3.5 h-3.5" />
                              <span>接受重合</span>
                            </button>
                          </div>
                        );
                      })}
                  </div>
                </div>
              )}

              {/* Outgoing pending status panel if any */}
              {couplesRegistry.some(c => c.partner1Id === currentUser.id && c.status === 'pending') && (
                <div className="border-t border-stone-100 pt-4 p-3.5 rounded-xl bg-[#FAF8F5] border border-stone-200">
                  <div className="flex items-center gap-2 text-stone-600">
                    <div className="w-2 h-2 rounded-full bg-yellow-500 animate-ping" />
                    <span className="text-xs font-bold text-stone-700">⌛ 已成功发送绑定请求，正在等待对方接受...</span>
                  </div>
                  <div className="text-[10px] text-stone-400 mt-1 pl-4 leading-relaxed">
                    请将您的 ID {currentUser.id} 告诉对方。在对方登录后，并在他/她的绑定中心点击“接受重合”即可进入！
                  </div>
                </div>
              )}
            </motion.div>
          </motion.div>
        ) : (
          <motion.div
            key="dashboard"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="max-w-4xl mx-auto px-2 md:px-6 pt-6 space-y-6"
          >
            <header className="flex flex-col sm:flex-row items-center justify-between bg-white border border-stone-200 p-4 px-6 rounded-3xl gap-4">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 bg-stone-800 text-white rounded-xl flex items-center justify-center">
                  <Heart className="w-4 h-4 fill-white" />
                </div>
                <div>
                  <h1 className="font-black text-stone-800 tracking-tight text-base">
                    IFUS : side story
                  </h1>
                </div>
              </div>

              <div className="flex items-center flex-wrap gap-3">
                <div className="bg-[#FAF8F5] border border-stone-200 rounded-xl px-4 py-2 text-xs font-semibold flex items-center gap-1.5 flex-wrap">
                  <span className="text-stone-500">我的视角:</span>
                  <span className="text-purple-700 bg-purple-50/80 border border-purple-250 px-2.5 py-0.5 rounded-lg font-black mr-1 text-xs">
                    {perspective} ({currentUser?.username})
                  </span>
                  <span className="text-stone-300">|</span>
                  <span className="text-stone-500 ml-1">伴侣:</span>
                  <span className="text-stone-850 font-extrabold mr-1">
                    {usersRegistry.find(u => u.id === (activeCouple?.partner1Id === currentUser?.id ? activeCouple?.partner2Id : activeCouple?.partner1Id))?.username || '未联络'}
                  </span>
                  <span className="text-stone-300">|</span>
                  <span className="text-stone-500 ml-1">当前时空:</span>
                  <span className="text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded font-black text-xs border border-emerald-200">
                    {universes.find(u => u.id === currentTimelineId)?.name || '主世界线'}
                  </span>
                  <span className="text-stone-300">|</span>
                  <div className="flex items-center gap-1 text-[11px] font-bold" title={cloudStatus ? `云同步模式: ${cloudStatus.provider}` : "正在连接云数据库..."}>
                    {cloudStatus?.isCloudConnected ? (
                      <>
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                        <span className="text-emerald-700 font-mono text-[10px] tracking-tight uppercase">☁️ CLOUD SYNC</span>
                      </>
                    ) : (
                      <>
                        <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-ping" />
                        <span className="text-amber-600 font-mono text-[10px] tracking-tight">☁️ LOCAL STORE</span>
                      </>
                    )}
                  </div>
                </div>

                {activeCouple?.id === 'COUPLE-TEST' ? (
                  <button
                    onClick={() => {
                      const oppositePerspective = perspective === '失效率' ? '五指琴' : '失效率';
                      const oppositeUserId = oppositePerspective === '失效率' ? 'IFUS-TEST1' : 'IFUS-TEST2';
                      
                      // Find or reconstruct the opposite test user
                      let oppositeUser = usersRegistry.find(u => u.id === oppositeUserId);
                      if (!oppositeUser) {
                        oppositeUser = {
                          id: oppositeUserId,
                          username: oppositePerspective,
                          password: '123',
                          perspective: oppositePerspective,
                          coupleId: 'COUPLE-TEST'
                        };
                        const updatedReg = [...usersRegistry.filter(u => u.id !== oppositeUserId), oppositeUser];
                        setUsersRegistry(updatedReg);
                        localStorage.setItem('ifus_users_registry', JSON.stringify(updatedReg));
                      }
                      
                      setCurrentUser(oppositeUser);
                      localStorage.setItem('ifus_current_user', JSON.stringify(oppositeUser));
                      
                      setPerspective(oppositePerspective);
                      localStorage.setItem('ifus_perspective', oppositePerspective);
                      
                      // Reload specific sandbox state
                      loadCoupleIsolatedData('COUPLE-TEST', oppositePerspective);
                      showToast(`🔄 已自由切换身份为「${oppositePerspective}」的观测视角！`);
                    }}
                    className="flex items-center gap-1.5 bg-purple-600 hover:bg-purple-700 text-white rounded-xl px-3.5 py-2 text-xs font-bold transition-all transform hover:scale-102 active:scale-98 shadow-sm cursor-pointer"
                    title="点击一键自由切换角色身份"
                  >
                    <RefreshCw className="w-3.5 h-3.5 text-purple-100" />
                    <span>🔄 切换测试身份</span>
                  </button>
                ) : (
                  <div className="bg-stone-50 text-stone-400 border border-stone-200 rounded-xl px-3 py-2 text-xs font-bold flex items-center gap-1.5 cursor-not-allowed">
                    <Shield className="w-3.5 h-3.5" />
                    <span>🔒 视角已锁定</span>
                  </div>
                )}

                <button
                  onClick={handleLogout}
                  className="flex items-center gap-1 hover:bg-stone-55 border border-stone-200 text-stone-600 bg-white px-3 py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>退出账号</span>
                </button>
              </div>
            </header>

            <AnimatePresence mode="wait">
              {currentScreen === 'timeline' ? (
                <motion.div
                  key="timeline-screen"
                  initial={{ opacity: 0, y: 15 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -15 }}
                  className="max-w-2xl mx-auto w-full space-y-5"
                >
                  {/* Multiverse Tabs Nav */}
                  <div className="flex justify-center pt-2">
                    <div className="flex gap-8 relative items-center justify-center border-b border-stone-200/80 pb-2 w-full max-w-sm mx-auto">
                      <button
                        onClick={() => setActiveTimelineTab('list')}
                        className={`relative pb-2.5 px-3 text-xs tracking-wider transition-all duration-300 cursor-pointer flex items-center gap-1.5 ${
                          activeTimelineTab === 'list'
                            ? 'font-black text-stone-900 opacity-100 scale-102'
                            : 'font-semibold text-stone-400 opacity-60 hover:opacity-90'
                        }`}
                      >
                        <span className="text-[13px]">📅</span>
                        <span className="uppercase font-mono">memory</span>
                        {activeTimelineTab === 'list' && (
                          <motion.div
                            layoutId="activeTimelineTabLine"
                            className="absolute bottom-0 left-0 right-0 h-[2.5px] bg-purple-600 rounded-full"
                            transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                          />
                        )}
                      </button>

                      <button
                        onClick={() => setActiveTimelineTab('tree')}
                        className={`relative pb-2.5 px-3 text-xs tracking-wider transition-all duration-300 cursor-pointer flex items-center gap-1.5 ${
                          activeTimelineTab === 'tree'
                            ? 'font-black text-stone-900 opacity-100 scale-102'
                            : 'font-semibold text-stone-400 opacity-60 hover:opacity-90'
                        }`}
                      >
                        <span className="text-[13px]">🌿</span>
                        <span className="uppercase font-mono">parallel</span>
                        {activeTimelineTab === 'tree' && (
                          <motion.div
                            layoutId="activeTimelineTabLine"
                            className="absolute bottom-0 left-0 right-0 h-[2.5px] bg-purple-600 rounded-full"
                            transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                          />
                        )}
                      </button>
                    </div>
                  </div>

                  {activeTimelineTab === 'list' ? (
                    <TimelineView
                      events={sortedEventsList}
                      selectedEventId={selectedEventId}
                      onSelectEvent={handleSelectEventChecked}
                      onAddEvent={handleAddEvent}
                      onDeleteEvent={handleDeleteEvent}
                      lockedEventIds={lockedEventIds}
                      gameMode={gameMode}
                      onSetGameMode={setGameMode}
                    />
                  ) : (
                    <TimeTreeView
                      universes={universes}
                      currentTimelineId={currentTimelineId}
                      onSwitchTimeline={(id) => {
                        setCurrentTimelineId(id);
                        const coupleId = getCoupleId();
                        localStorage.setItem(`ifus_current_timeline_id_${coupleId}`, id);
                        showToast(`已成功穿越至平行世界时空！`);
                        setActiveTimelineTab('list');
                      }}
                      allEvents={events}
                    />
                  )}
                </motion.div>
              ) : (
                <motion.div
                  key="detail-screen"
                  initial={{ opacity: 0, y: 15 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -15 }}
                >
                  {activeEvent ? (
                    <EventDetailPanel
                      event={activeEvent}
                      currentPerspective={perspective}
                      playedChoiceId={playedChoices[`${perspective}-${activeEvent.id}`] || null}
                      onSaveEvent={handleUpdateEvent}
                      onSelectOption={(choice) => handleSelectOption(activeEvent.id, choice)}
                      onResetSelection={() => handleResetSelection(activeEvent.id)}
                      onAddNote={(content, color, img) => handleAddNote(activeEvent.id, content, color, img)}
                      onDeleteNote={(noteId) => handleDeleteNote(activeEvent.id, noteId)}
                      allEvents={sortedEventsList}
                      onBack={() => setCurrentScreen('timeline')}
                      gameMode={gameMode}
                    />
                  ) : (
                    <div className="bg-white border border-stone-200 rounded-3xl p-12 text-center text-stone-400 text-xs font-medium">
                      无主线故事
                    </div>
                  )}
                </motion.div>
              )}
            </AnimatePresence>

            {/* Floating leaderboard toggler available anywhere once side-story launches */}
            {perspective && (
              <button
                onClick={() => setShowLeaderboard(true)}
                className="fixed bottom-6 right-6 z-[80] w-14 h-14 bg-stone-900 hover:bg-stone-800 text-white rounded-full flex items-center justify-center shadow-2xl hover:scale-110 active:scale-95 transition-all duration-300 border border-stone-800 cursor-pointer animate-none group"
                title="查看排行榜数据"
              >
                <Award className="w-6 h-6 group-hover:rotate-12 transition-transform duration-300 text-yellow-500" />
              </button>
            )}

            {/* Leaderboard Floating Popup Dialog */}
            <AnimatePresence>
              {showLeaderboard && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center bg-stone-900/60 backdrop-blur-md p-4">
                  <motion.div
                    initial={{ scale: 0.95, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    exit={{ scale: 0.95, opacity: 0 }}
                    className="relative max-w-lg w-full bg-[#FAF8F5] border border-stone-200 rounded-[32px] p-6 shadow-2xl space-y-6"
                  >
                    <button
                      onClick={() => setShowLeaderboard(false)}
                      className="absolute top-4 right-4 bg-stone-200/80 hover:bg-stone-300/80 text-stone-700 hover:text-stone-900 w-8 h-8 rounded-full flex items-center justify-center transition-all cursor-pointer font-extrabold text-xs border border-stone-300"
                    >
                      ✕
                    </button>

                    <div className="pt-2">
                      <Leaderboard
                        stats={stats}
                        onExport={handleExportData}
                        onImport={handleImportData}
                      />
                    </div>
                  </motion.div>
                </div>
              )}
            </AnimatePresence>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Delete Confirmation Dialog */}
      <AnimatePresence>
        {deleteDialogEventId && (
          <div className="fixed inset-0 z-[120] flex items-center justify-center bg-stone-900/60 backdrop-blur-md p-4">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white border border-stone-200 p-6 rounded-3xl max-w-sm w-full space-y-4 shadow-2xl"
            >
              <h3 className="text-sm font-bold text-stone-800">确认删除该回忆</h3>
              <p className="text-xs text-stone-500 leading-relaxed font-semibold">
                确定要删除这天的所有回忆吗？此操作会导致您所属视角下的所有便利贴消息和探索支线被清空，操作不可撤销。
              </p>
              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  onClick={() => setDeleteDialogEventId(null)}
                  className="border border-stone-200 text-stone-600 px-3.5 py-1.5 rounded-xl text-xs font-bold hover:bg-stone-100 cursor-pointer"
                >
                  取消
                </button>
                <button
                  onClick={() => {
                    const id = deleteDialogEventId;
                    const updated = events.filter(e => e.id !== id);
                    saveEventsToStorage(updated);
                    
                    const newPlayed = { ...playedChoices };
                    delete newPlayed[`失效率-${id}`];
                    delete newPlayed[`五指琴-${id}`];
                    setPlayedChoices(newPlayed);
                    localStorage.setItem('ifus_played_choices', JSON.stringify(newPlayed));

                    if (selectedEventId === id) {
                      setSelectedEventId(updated[0]?.id || null);
                    }
                    showToast(`该回忆已成功删除`);
                    setDeleteDialogEventId(null);
                    setCurrentScreen('timeline');
                  }}
                  className="bg-red-500 hover:bg-red-650 text-white px-4 py-1.5 rounded-xl text-xs font-bold shadow-md cursor-pointer"
                >
                  确认删除
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Full screen GameOver modal overlay */}
      <AnimatePresence>
        {activeGameOverState && activeGameOverState.choice && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[110] bg-zinc-950/95 backdrop-blur-md flex flex-col items-center justify-center p-6 text-center select-none"
          >
            <div className="max-w-md w-full space-y-8 p-8 border border-red-500/20 bg-zinc-900/60 rounded-3xl shadow-2xl relative overflow-hidden ring-1 ring-red-500/15">
              {/* Pulsing deep red light effect */}
              <div className="absolute -top-12 -left-12 w-32 h-32 bg-red-600/10 blur-3xl rounded-full" />
              <div className="absolute -bottom-12 -right-12 w-32 h-32 bg-rose-600/15 blur-3xl rounded-full" />

              <div className="space-y-3">
                <motion.div
                  initial={{ scale: 0.8, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ delay: 0.15, type: 'spring' }}
                  className="mx-auto w-16 h-16 rounded-full bg-red-950/60 border border-red-500/40 flex items-center justify-center text-red-500 text-3xl shadow-[0_0_20px_rgba(239,68,68,0.25)] animate-pulse"
                >
                  💀
                </motion.div>
                
                <h2 className="text-4xl font-extrabold text-red-500 tracking-widest uppercase">
                  GAME OVER
                </h2>
                <p className="text-[10px] tracking-wide font-mono text-zinc-500 uppercase">
                  探索线路受限中止
                </p>
              </div>

              <div className="bg-zinc-950/80 p-5 rounded-2xl border border-zinc-800 text-left space-y-3.5">
                <div>
                  <span className="text-[10px] font-bold text-red-400 block tracking-wider uppercase">致命抉择:</span>
                  <span className="text-xs font-semibold text-zinc-200 mt-1 block leading-relaxed bg-zinc-900/50 p-2.5 rounded-lg border border-zinc-800/80">
                    "{activeGameOverState.choice.text}"
                  </span>
                </div>

                <div>
                  <span className="text-[10px] font-bold text-zinc-500 block tracking-wider uppercase">结局详情:</span>
                  <p className="text-xs text-zinc-400 mt-1 leading-relaxed font-semibold font-medium">
                    {activeGameOverState.choice.reaction || "在这个重要的抉择点，做出了导致故事线戛然而止的极点终局结局。"}
                  </p>
                </div>

                <div className="border-t border-zinc-800/80 pt-2.5 flex items-center justify-between text-xs text-zinc-400">
                  <span className="font-semibold font-bold">影响评分:</span>
                  <span className="text-red-500 font-extrabold tracking-tight bg-red-950/40 px-2 py-0.5 rounded-md">
                    {activeGameOverState.choice.points}
                  </span>
                </div>
              </div>

              <div className="pt-4 flex flex-col gap-2.5">
                <button
                  onClick={() => {
                    handleResetSelection(activeGameOverState.eventId);
                    setActiveGameOverState(null);
                  }}
                  className="w-full bg-red-600 hover:bg-red-700 active:scale-98 text-white py-3 rounded-2xl font-bold text-xs shadow-lg shadow-red-900/30 transition-all border border-red-500/20 cursor-pointer"
                >
                  悔棋重来 (撤回本选)
                </button>

                <button
                  onClick={() => {
                    setActiveGameOverState(null);
                    handleSetPerspective(null);
                  }}
                  className="w-full bg-zinc-850 hover:bg-zinc-800 active:scale-98 text-zinc-300 py-2.5 rounded-2xl font-semibold text-[11px] transition-all border border-zinc-750 cursor-pointer"
                >
                  换个视角 (返回门口)
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Full screen FastSpeed congratulation modal overlay */}
      <AnimatePresence>
        {activeFastSpeedState && activeFastSpeedState.choice && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[110] bg-stone-950/90 backdrop-blur-md flex flex-col items-center justify-center p-6 text-center select-none"
          >
            <div className="max-w-md w-full space-y-8 p-8 border border-emerald-500/30 bg-zinc-900/95 rounded-3xl shadow-2xl relative overflow-hidden ring-1 ring-emerald-500/20 text-white">
              {/* Pulsing deep emerald light effect */}
              <div className="absolute -top-12 -left-12 w-32 h-32 bg-emerald-500/15 blur-3xl rounded-full" />
              <div className="absolute -bottom-12 -right-12 w-32 h-32 bg-emerald-450/10 blur-3xl rounded-full" />

              <div className="space-y-3">
                <motion.div
                  initial={{ scale: 0.8, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ delay: 0.15, type: 'spring' }}
                  className="mx-auto w-16 h-16 rounded-full bg-emerald-950/60 border border-emerald-500/40 flex items-center justify-center shadow-[0_0_25px_rgba(16,185,129,0.5)] animate-pulse"
                >
                  <Zap className="w-8 h-8 text-emerald-400 fill-emerald-400" />
                </motion.div>
                
                <h2 className="text-3xl font-extrabold text-emerald-400 tracking-wider uppercase">
                  FASTSPEED UNLOCKED!
                </h2>
                <p className="text-[10px] tracking-widest font-mono text-zinc-400 uppercase">
                  开启捷径 · 跨越时空阻隔
                </p>
              </div>

              <div className="bg-zinc-950/80 p-5 rounded-2xl border border-zinc-800 text-left space-y-3.5">
                <div>
                  <span className="text-[10px] font-bold text-emerald-400 block tracking-wider uppercase">触发决策:</span>
                  <span className="text-xs font-semibold text-zinc-200 mt-1 block leading-relaxed bg-zinc-900/50 p-2.5 rounded-lg border border-zinc-800/80">
                    "{activeFastSpeedState.choice.text}"
                  </span>
                </div>

                <div>
                  <span className="text-[10px] font-bold text-zinc-500 block tracking-wider uppercase">时空解锁效应:</span>
                  <p className="text-xs text-zinc-300 mt-1 leading-relaxed font-semibold">
                    🎉 恭喜！当前选择触发了 FastSpeed 时空跃迁。该视角已自动为您一键解锁、打通后续所有的阻碍，直至未来的目标里程碑节点！
                  </p>
                </div>

                {activeFastSpeedState.choice.fastSpeedTargetEventId && (
                  <div className="border-t border-zinc-800/80 pt-2.5 flex items-center justify-between text-xs text-zinc-400">
                    <span className="font-semibold text-zinc-400">解锁目的地:</span>
                    <span className="text-emerald-400 font-extrabold tracking-tight bg-emerald-950/40 px-2 py-0.5 rounded-md">
                      {(() => {
                        const tgt = events.find(e => e.id === activeFastSpeedState.choice.fastSpeedTargetEventId);
                        return tgt ? `[${tgt.date}] ${tgt.title}` : "后续回忆";
                      })()}
                    </span>
                  </div>
                )}
              </div>

              <div className="pt-4">
                <button
                  onClick={() => {
                    setActiveFastSpeedState(null);
                  }}
                  className="w-full bg-emerald-500 hover:bg-emerald-600 active:scale-98 text-zinc-950 py-3.5 rounded-2xl font-bold text-xs shadow-lg shadow-emerald-900/35 transition-all border border-emerald-400/20 cursor-pointer"
                >
                  时空跨越 · 开始探索
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Full screen Parallel Universe unlocked congratulate modal overlay */}
      <AnimatePresence>
        {activePortalState && activePortalState.choice && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[110] bg-zinc-950/95 backdrop-blur-sm flex flex-col items-center justify-center p-4 text-center select-none text-white overflow-y-auto"
          >
            <div className="max-w-md w-full max-h-[92vh] overflow-y-auto space-y-4 p-6 sm:p-8 border border-purple-500/30 bg-zinc-900/95 rounded-3xl shadow-2xl relative ring-1 ring-purple-500/20">
              {/* Pulsing purple stardust light effect */}
              <div className="absolute -top-12 -left-12 w-32 h-32 bg-purple-600/20 blur-3xl rounded-full pointer-events-none" />
              <div className="absolute -bottom-12 -right-12 w-32 h-32 bg-indigo-600/15 blur-3xl rounded-full pointer-events-none" />

              <div className="space-y-2">
                <motion.div
                  initial={{ scale: 0.8, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ delay: 0.15, type: 'spring' }}
                  className="mx-auto w-12 h-12 rounded-full bg-purple-950/60 border border-purple-500/40 flex items-center justify-center text-purple-400 text-2xl shadow-[0_0_25px_rgba(168,85,247,0.5)] animate-pulse"
                >
                  🌌
                </motion.div>
                
                <h2 className="text-2xl font-black text-purple-400 tracking-wider uppercase">
                  PARALLEL UNIVERSE DISCOVERED!
                </h2>
                <p className="text-[9px] tracking-widest font-mono text-zinc-400 uppercase">
                  因果偏折 · 成功解锁平行世界线
                </p>
              </div>

              <div className="bg-zinc-950/85 p-4 rounded-xl border border-zinc-800 text-left space-y-3">
                <div>
                  <span className="text-[9px] font-bold text-purple-400 block tracking-wider uppercase">心动抉择:</span>
                  <span className="text-xs font-semibold text-zinc-200 mt-0.5 block leading-relaxed bg-zinc-900/50 p-2 rounded-lg border border-zinc-800/80">
                    "{activePortalState.choice.text}"
                  </span>
                </div>

                <div>
                  <span className="text-[9px] font-bold text-zinc-500 block tracking-wider uppercase">平行时空效应:</span>
                  <p className="text-[11px] text-zinc-300 mt-0.5 leading-relaxed font-semibold">
                    🌌 因你的心动抉择，故事裂变出命运的分歧。这一刻，你们在全新的维度中，翻开了全然独立并行的回忆篇章。
                  </p>
                  <p className="text-xs text-purple-300 mt-2 font-bold flex items-center gap-1.5 bg-purple-950/40 p-2 rounded-lg border border-purple-900/40">
                    🌿 解锁入口: 「 {activePortalState.choice.portalTimelineName} 」
                  </p>
                </div>
              </div>

              <div className="pt-2 flex flex-col gap-2">
                <button
                  onClick={() => {
                    const portalId = activePortalState.choice.portalTimelineId;
                    if (portalId) {
                      setCurrentTimelineId(portalId);
                      localStorage.setItem('ifus_current_timeline_id', portalId);
                      setActiveTimelineTab('list');
                      setCurrentScreen('timeline');
                      showToast(`已穿梭至新宇宙`);
                    }
                    setActivePortalState(null);
                  }}
                  className="w-full bg-purple-600 hover:bg-purple-700 active:scale-98 text-white py-3 rounded-xl font-bold text-xs shadow-lg shadow-purple-900/35 transition-all border border-purple-500/20 cursor-pointer"
                >
                  🚀 ENTER
                </button>

                <button
                  onClick={() => {
                    setActivePortalState(null);
                  }}
                  className="w-full bg-zinc-800 hover:bg-zinc-700 active:scale-98 text-zinc-300 py-2 rounded-xl font-semibold text-[11px] transition-all border border-zinc-700 cursor-pointer"
                >
                  留在当前时空 (稍后前去)
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
