import { useState, useEffect } from 'react';
import Sidebar from './components/Sidebar';
import ChatInterface from './components/ChatInterface';
import { api } from './api';
import BudgetApp from './budget/BudgetApp';
import LandingPage from './landing/LandingPage';
import StoreApp from './store/StoreApp';
import './App.css';

function getModeFromHash() {
  const h = (window.location.hash || '').toLowerCase();
  if (h === '#landing' || h.startsWith('#landing/')) return 'landing';
  if (h === '#council' || h.startsWith('#council/')) return 'council';
  if (h === '#store' || h.startsWith('#store/')) return 'store';
  return 'budget';
}

function App() {
  const [mode, setMode] = useState(() => getModeFromHash());
  const [conversations, setConversations] = useState([]);
  const [currentConversationId, setCurrentConversationId] = useState(null);
  const [currentConversation, setCurrentConversation] = useState(null);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    const onHashChange = () => setMode(getModeFromHash());
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  // Load conversations when entering council mode
  useEffect(() => {
    if (mode === 'council') {
      loadConversations();
    }
  }, [mode]); // eslint-disable-line react-hooks/exhaustive-deps

  // Load conversation details when selected
  useEffect(() => {
    if (mode === 'council' && currentConversationId) {
      loadConversation(currentConversationId);
    }
  }, [mode, currentConversationId]); // eslint-disable-line react-hooks/exhaustive-deps

  const loadConversations = async () => {
    try {
      const convs = await api.listConversations();
      setConversations(convs);
    } catch (error) {
      console.error('Failed to load conversations:', error);
    }
  };

  const loadConversation = async (id) => {
    try {
      const conv = await api.getConversation(id);
      setCurrentConversation(conv);
    } catch (error) {
      console.error('Failed to load conversation:', error);
    }
  };

  const handleNewConversation = async () => {
    try {
      const newConv = await api.createConversation();
      setConversations([
        { id: newConv.id, created_at: newConv.created_at, message_count: 0 },
        ...conversations,
      ]);
      setCurrentConversationId(newConv.id);
    } catch (error) {
      console.error('Failed to create conversation:', error);
    }
  };

  const handleSelectConversation = (id) => {
    setCurrentConversationId(id);
  };

  const handleSendMessage = async (content) => {
    if (!currentConversationId) return;

    setIsLoading(true);
    try {
      // Optimistically add user message to UI
      const userMessage = { role: 'user', content };
      setCurrentConversation((prev) => ({
        ...prev,
        messages: [...prev.messages, userMessage],
      }));

      // Create a partial assistant message that will be updated progressively
      const assistantMessage = {
        role: 'assistant',
        stage1: null,
        stage2: null,
        stage3: null,
        metadata: null,
        loading: {
          stage1: false,
          stage2: false,
          stage3: false,
        },
      };

      // Add the partial assistant message
      setCurrentConversation((prev) => ({
        ...prev,
        messages: [...prev.messages, assistantMessage],
      }));

      // Send message with streaming
      await api.sendMessageStream(currentConversationId, content, (eventType, event) => {
        switch (eventType) {
          case 'stage1_start':
            setCurrentConversation((prev) => {
              const messages = [...prev.messages];
              const lastMsg = messages[messages.length - 1];
              lastMsg.loading.stage1 = true;
              return { ...prev, messages };
            });
            break;

          case 'stage1_complete':
            setCurrentConversation((prev) => {
              const messages = [...prev.messages];
              const lastMsg = messages[messages.length - 1];
              lastMsg.stage1 = event.data;
              lastMsg.loading.stage1 = false;
              return { ...prev, messages };
            });
            break;

          case 'stage2_start':
            setCurrentConversation((prev) => {
              const messages = [...prev.messages];
              const lastMsg = messages[messages.length - 1];
              lastMsg.loading.stage2 = true;
              return { ...prev, messages };
            });
            break;

          case 'stage2_complete':
            setCurrentConversation((prev) => {
              const messages = [...prev.messages];
              const lastMsg = messages[messages.length - 1];
              lastMsg.stage2 = event.data;
              lastMsg.metadata = event.metadata;
              lastMsg.loading.stage2 = false;
              return { ...prev, messages };
            });
            break;

          case 'stage3_start':
            setCurrentConversation((prev) => {
              const messages = [...prev.messages];
              const lastMsg = messages[messages.length - 1];
              lastMsg.loading.stage3 = true;
              return { ...prev, messages };
            });
            break;

          case 'stage3_complete':
            setCurrentConversation((prev) => {
              const messages = [...prev.messages];
              const lastMsg = messages[messages.length - 1];
              lastMsg.stage3 = event.data;
              lastMsg.loading.stage3 = false;
              return { ...prev, messages };
            });
            break;

          case 'title_complete':
            // Reload conversations to get updated title
            loadConversations();
            break;

          case 'complete':
            // Stream complete, reload conversations list
            loadConversations();
            setIsLoading(false);
            break;

          case 'error':
            console.error('Stream error:', event.message);
            setIsLoading(false);
            break;

          default:
            console.log('Unknown event type:', eventType);
        }
      });
    } catch (error) {
      console.error('Failed to send message:', error);
      // Remove optimistic messages on error
      setCurrentConversation((prev) => ({
        ...prev,
        messages: prev.messages.slice(0, -2),
      }));
      setIsLoading(false);
    }
  };

  const switchMode = (nextMode) => {
    if (nextMode === 'landing') window.location.hash = '#landing';
    else if (nextMode === 'council') window.location.hash = '#council';
    else if (nextMode === 'store') window.location.hash = '#store';
    else window.location.hash = '#budget';
  };

  return (
    <div className="app">
      <div className="topbar">
        <div className="brand">Local Apps</div>
        <div className="mode-switch">
          <button
            className={`mode-btn ${mode === 'budget' ? 'active' : ''}`}
            onClick={() => switchMode('budget')}
          >
            Budget Tracker
          </button>
          <button
            className={`mode-btn ${mode === 'landing' ? 'active' : ''}`}
            onClick={() => switchMode('landing')}
          >
            Skincare Landing
          </button>
          <button
            className={`mode-btn ${mode === 'store' ? 'active' : ''}`}
            onClick={() => switchMode('store')}
          >
            Skincare Store
          </button>
          <button
            className={`mode-btn ${mode === 'council' ? 'active' : ''}`}
            onClick={() => switchMode('council')}
          >
            LLM Council
          </button>
        </div>
      </div>

      {mode === 'budget' ? (
        <div className="budget-shell">
          <BudgetApp />
        </div>
      ) : mode === 'landing' ? (
        <div className="landing-shell">
          <LandingPage onShopNow={() => switchMode('store')} />
        </div>
      ) : mode === 'store' ? (
        <div className="store-shell">
          <StoreApp />
        </div>
      ) : (
        <div className="council-shell">
          <Sidebar
            conversations={conversations}
            currentConversationId={currentConversationId}
            onSelectConversation={handleSelectConversation}
            onNewConversation={handleNewConversation}
          />
          <ChatInterface
            conversation={currentConversation}
            onSendMessage={handleSendMessage}
            isLoading={isLoading}
          />
        </div>
      )}
    </div>
  );
}

export default App;
