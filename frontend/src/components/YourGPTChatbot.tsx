import { useEffect } from 'react';

const YourGPTChatbot = () => {
  useEffect(() => {
    // Avoid re-initializing if already present
    if (document.getElementById('yourgpt-chatbot')) return;

    // Set the global widget ID as user requested
    // "window" needs strict typing bypass in TypeScript often, or extension of Window interface
    // @ts-ignore
    window.YGC_WIDGET_ID = "c62d8fa8-6ac0-47bb-ab59-afcc7ea2e7bc";

    const script = document.createElement('script');
    script.src = "https://widget.yourgpt.ai/script.js";
    script.id = 'yourgpt-chatbot';
    script.async = true;
    script.defer = true;

    document.body.appendChild(script);

    return () => {
      // Optional cleanup if needed in future
    };
  }, []);

  // The widget renders itself via the script, so no JSX needed here
  return null;
};

export default YourGPTChatbot;
