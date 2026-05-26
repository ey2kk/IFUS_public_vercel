@import url('https://fonts.googleapis.com/css2?family=Comfortaa:wght@400;700&family=Noto+Serif+SC:wght@400;600;700&display=swap');
@import "tailwindcss";

@theme {
  --font-serif: "Noto Serif SC", serif;
}

.handwritten-style {
  font-family: inherit;
}

/* Custom continuous glowing animation / micro-interaction */
@keyframes heartPulse {
  0%, 100% { transform: scale(1); }
  50% { transform: scale(1.08); }
}

.animate-heartPulse {
  animation: heartPulse 3s infinite ease-in-out;
}
