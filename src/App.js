import { useCallback, useEffect, useRef, useState } from 'react';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import './App.css';
import { createHarmonyUser, getAuthErrorMessage, refreshSignedInUser, requestPasswordReset, resendVerificationEmail, signInUser } from './auth';
import { auth, firebaseApiKey, firebaseProjectId, firebaseReady } from './firebase';

const API_ORIGIN = process.env.REACT_APP_API_URL || (process.env.NODE_ENV === 'development' ? 'http://localhost:4000' : '');
const apiUrl = path => `${API_ORIGIN}${path}`;
const initialAiMessages = () => [{ from: 'bot', text: "Hi, I’m Harmony. I’m here to listen and help you work through what’s on your mind. How are you feeling right now?" }];

async function apiRequest(path, options = {}) {
  const token = auth?.currentUser ? await auth.currentUser.getIdToken() : null;
  const response = await fetch(apiUrl(path), {
    ...options,
    headers: { 'Content-Type': 'application/json', 'X-Firebase-Key': firebaseApiKey, 'X-Firebase-Project': firebaseProjectId, ...(token ? { Authorization: `Bearer ${token}` } : {}), ...options.headers }
  });
  const result = await response.json();
  if (!response.ok) throw new Error(result.error || 'The request could not be completed.');
  return result;
}

const Icon = ({ name, size = 20 }) => {
  const paths = {
    heart: <><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8l1.1 1.1L12 21l7.8-7.5 1.1-1.1a5.5 5.5 0 0 0-.1-7.8Z"/><path d="M7.5 12h2l1-2.2 2.1 4.6 1.2-2.4h2.7"/></>,
    users: <><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8"/></>,
    chat: <><path d="M21 15a4 4 0 0 1-4 4H8l-5 3V7a4 4 0 0 1 4-4h10a4 4 0 0 1 4 4Z"/><path d="M8 9h8M8 13h5"/></>,
    shield: <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z"/>,
    arrow: <path d="m9 18 6-6-6-6"/>,
    send: <><path d="m22 2-7 20-4-9-9-4Z"/><path d="M22 2 11 13"/></>,
    menu: <><path d="M4 6h16M4 12h16M4 18h16"/></>,
    close: <><path d="M18 6 6 18M6 6l12 12"/></>,
    clock: <><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></>,
    lock: <><rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/></>,
    check: <path d="m5 12 4 4L19 6"/>,
    phone: <path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 2 .7 2.8a2 2 0 0 1-.5 2.1L8.1 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.5c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2.1Z"/>
  };
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name]}</svg>;
};

function App() {
  const [showWelcome, setShowWelcome] = useState(true);
  const [view, setView] = useState('home');
  const [menuOpen, setMenuOpen] = useState(false);
  const [message, setMessage] = useState('');
  const [conversationId, setConversationId] = useState(null);
  const [isReplying, setIsReplying] = useState(false);
  const [chatSaveWarning, setChatSaveWarning] = useState('');
  const [chatConversations, setChatConversations] = useState([]);
  const [switchingConversation, setSwitchingConversation] = useState(false);
  const [messages, setMessages] = useState(initialAiMessages);
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [authLoading, setAuthLoading] = useState(firebaseReady);

  useEffect(() => {
    window.history.replaceState({ harmonyView: 'welcome' }, '', window.location.pathname);
    const handleBack = event => {
      const next = event.state?.harmonyView;
      if (!next || next === 'welcome') { setShowWelcome(true); setMenuOpen(false); return; }
      setShowWelcome(false); setView(next); setMenuOpen(false);
    };
    window.addEventListener('popstate', handleBack);
    return () => window.removeEventListener('popstate', handleBack);
  }, []);

  useEffect(() => {
    if (!auth) return undefined;
    return onAuthStateChanged(auth, async current => {
      setUser(current);
      setConversationId(null);
      setMessages(initialAiMessages());
      setChatSaveWarning('');
      setChatConversations([]);
      try {
        const nextProfile = current && !current.isAnonymous ? await apiRequest('/api/me') : null;
        if (auth.currentUser?.uid === current?.uid) setProfile(nextProfile);
      } catch {
        if (auth.currentUser?.uid === current?.uid) setProfile(null);
      } finally {
        setAuthLoading(false);
      }
    });
  }, []);

  useEffect(() => {
    if (!profile?.uid || profile.role !== 'student') return;
    let cancelled = false;
    apiRequest('/api/chat/latest').then(saved => {
      if (cancelled || auth.currentUser?.uid !== profile.uid || !saved.conversationId) return;
      setConversationId(saved.conversationId);
      setMessages(saved.messages.map(item => ({ from: item.role === 'assistant' ? 'bot' : 'user', text: item.text, urgent: item.urgent })));
      setChatSaveWarning(saved.persistenceAvailable === false ? 'This conversation is stored only on this Harmony server until the latest Firestore rules are published.' : '');
    }).catch(() => {});
    apiRequest('/api/chat/conversations').then(items => { if (!cancelled) setChatConversations(items); }).catch(() => {});
    return () => { cancelled = true; };
  }, [profile?.uid, profile?.role]);

  const navigate = (next, replace = false) => {
    setShowWelcome(false); setView(next); setMenuOpen(false);
    window.history[replace ? 'replaceState' : 'pushState']({ harmonyView: next }, '', `#${next}`);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };
  const workspaceFor = nextProfile => {
    if (nextProfile?.role === 'admin') return 'admin';
    if (['counsellor', 'senior_counsellor'].includes(nextProfile?.role)) return 'counsellor';
    if (nextProfile?.role === 'student') return 'ai';
    return 'home';
  };
  const homeFor = nextProfile => nextProfile?.role === 'admin' ? 'admin' : ['counsellor', 'senior_counsellor'].includes(nextProfile?.role) ? 'counsellor' : 'home';
  useEffect(() => {
    const roleHome = homeFor(profile);
    if (view === 'home' && roleHome !== 'home') {
      setView(roleHome);
      window.history.replaceState({ harmonyView: roleHome }, '', `#${roleHome}`);
    }
  }, [profile, view]);
  const enterHarmony = () => navigate(homeFor(profile));
  const beginChat = () => navigate(user && !user.isAnonymous && user.emailVerified ? workspaceFor(profile) : 'entry');
  const handleSignOut = async () => {
    setProfile(null);
    if (auth) await signOut(auth);
    navigate('home');
  };
  const sendMessage = async (e) => {
    e.preventDefault();
    const text = message.trim();
    if (!text || isReplying) return;
    setMessages(current => [...current, { from: 'user', text }]);
    setMessage('');
    setIsReplying(true);
    try {
      const result = await apiRequest('/api/chat', { method: 'POST', body: JSON.stringify({ message: text, conversationId }) });
      setConversationId(result.conversationId);
      setChatSaveWarning(result.saveWarning || '');
      setMessages(current => [...current, { from: 'bot', text: result.text, urgent: result.urgent }]);
      if (profile) apiRequest('/api/chat/conversations').then(setChatConversations).catch(() => {});
    } catch {
      setMessages(current => [...current, { from: 'bot', text: "I’m having trouble connecting right now. Please try again shortly. If this is an emergency in Ghana, call 112." }]);
    } finally { setIsReplying(false); }
  };

  const startNewChat = () => {
    setConversationId(null); setMessages(initialAiMessages()); setMessage(''); setChatSaveWarning('');
  };

  const openConversation = async idValue => {
    if (idValue === conversationId || switchingConversation) return;
    setSwitchingConversation(true); setChatSaveWarning('');
    try {
      const saved = await apiRequest(`/api/chat/conversations/${idValue}`);
      setConversationId(idValue);
      setMessages(saved.messages.map(item => ({ from: item.role === 'assistant' ? 'bot' : 'user', text: item.text, urgent: item.urgent })));
      setChatSaveWarning('');
    } catch { setChatSaveWarning('That conversation could not be opened.'); }
    finally { setSwitchingConversation(false); }
  };

  const renameConversation = async (idValue, title) => {
    const updated = await apiRequest(`/api/chat/conversations/${idValue}`, { method: 'PATCH', body: JSON.stringify({ title }) });
    setChatConversations(current => current.map(item => item.id === idValue ? { ...item, title: updated.title } : item));
  };

  const deleteConversation = async idValue => {
    if (!window.confirm('Delete this conversation permanently? This cannot be undone.')) return;
    await apiRequest(`/api/chat/conversations/${idValue}`, { method: 'DELETE' });
    setChatConversations(current => current.filter(item => item.id !== idValue));
    if (idValue === conversationId) startNewChat();
  };

  const clearCurrentChat = async () => {
    if (!conversationId) return startNewChat();
    if (!window.confirm('Delete this conversation permanently?')) return;
    try {
      if (profile) await apiRequest(`/api/chat/conversations/${conversationId}`, { method: 'DELETE' });
      startNewChat();
      if (profile) setChatConversations(await apiRequest('/api/chat/conversations'));
    } catch { setChatSaveWarning('The conversation could not be deleted.'); }
  };

  if (showWelcome) return <Welcome onEnter={enterHarmony} />;

  return (
    <div className="app">
      <header className="nav-wrap">
        <nav className="nav" aria-label="Main navigation">
          <button className="brand" onClick={() => navigate(homeFor(profile))} aria-label="Harmony home">
            <span className="brand-mark"><Icon name="heart" size={25}/></span>
            <span className="brand-copy">harmony<small>with HTU Counselling</small></span>
          </button>
          <div className={`nav-links ${menuOpen ? 'open' : ''}`}>
            {(!profile || profile.role === 'student') && <button onClick={() => navigate('home')}>How it works</button>}
            {(!profile || profile.role === 'student') && <button onClick={beginChat}>Harmony chat</button>}
            {(!profile || profile.role === 'student') && <button onClick={() => navigate('therapist')}>Find a counsellor</button>}
            {profile && profile.role !== 'admin' && profile.role !== 'applicant' && <button onClick={() => navigate('inbox')}>Messages</button>}
            {['counsellor', 'senior_counsellor'].includes(profile?.role) && <button onClick={() => navigate('counsellor')}>Counsellor workspace</button>}
            {profile?.role === 'admin' && <button onClick={() => navigate('admin')}>HTU admin</button>}
            {!authLoading && user && !user.isAnonymous
              ? <button className="nav-signin" onClick={handleSignOut}>Sign out {profile?.alias ? `(${profile.alias})` : ''}</button>
              : <button className="nav-signin" disabled={authLoading} onClick={() => navigate('auth')}>{authLoading ? 'Checking account…' : 'Sign in'}</button>}
            <button className="nav-cta" onClick={beginChat}>{profile?.role === 'admin' ? 'Admin dashboard' : ['counsellor', 'senior_counsellor'].includes(profile?.role) ? 'Counsellor workspace' : 'Start a conversation'}</button>
          </div>
          <button className="menu-button" onClick={() => setMenuOpen(!menuOpen)} aria-label="Toggle menu"><Icon name={menuOpen ? 'close' : 'menu'}/></button>
        </nav>
      </header>

      {view === 'home' && <Home onAI={beginChat} onTherapist={() => navigate('therapist')} />}
      {view === 'entry' && <ChatEntry onGuest={() => navigate('ai')} onAccount={() => navigate('auth')} />}
      {view === 'ai' && (!profile || profile.role === 'student') && <AIChat messages={messages} message={message} setMessage={setMessage} sendMessage={sendMessage} isReplying={isReplying} profile={profile} saveWarning={chatSaveWarning} conversations={chatConversations} conversationId={conversationId} switchingConversation={switchingConversation} onNewChat={startNewChat} onOpenConversation={openConversation} onRenameConversation={renameConversation} onDeleteConversation={deleteConversation} onClearChat={clearCurrentChat} onTherapist={() => navigate('therapist')} />}
      {view === 'therapist' && <Therapist profile={profile} onAuth={() => navigate('auth')} onInbox={() => navigate('inbox')} />}
      {view === 'auth' && <AuthScreen onProfile={setProfile} onDone={nextProfile => navigate(workspaceFor(nextProfile))} />}
      {view === 'counsellor' && <CounsellorWorkspace profile={profile} />}
      {view === 'admin' && <AdminReview />}
      {view === 'inbox' && <SupportInbox profile={profile} onAuth={() => navigate('auth')} onTherapist={() => navigate('therapist')} />}

      {view !== 'ai' && <footer>
        <div className="footer-brand"><span className="brand-mark small"><Icon name="heart" size={19}/></span><strong>harmony</strong></div>
        <p>Support for the moments that matter.</p>
        <div><button>Privacy</button><button>Terms</button><button>Accessibility</button></div>
        <small>Harmony is not a substitute for professional medical advice, diagnosis, or treatment.</small>
      </footer>}
    </div>
  );
}

function Welcome({ onEnter }) {
  return <main className="welcome-screen">
    <div className="welcome-content">
      <div className="welcome-logo"><Icon name="heart" size={38}/></div>
      <p className="welcome-kicker">A SAFE SPACE TO BE HEARD</p>
      <h1>Welcome to <em>Harmony</em></h1>
      <p className="welcome-copy">Your judgment-free, safe space for mental health support — here to listen, understand, and help you find a calmer way forward.</p>
      <button onClick={onEnter}>Enter Harmony <Icon name="arrow" size={18}/></button>
      <span className="welcome-note"><Icon name="lock" size={14}/> Private, supportive, and available 24/7</span>
    </div>
  </main>;
}

function ChatEntry({ onGuest, onAccount }) {
  return <main className="entry-page">
    <section className="entry-card">
      <div className="entry-heading">
        <span className="entry-mark"><Icon name="heart" size={30}/></span>
        <div className="section-label">BEFORE WE BEGIN</div>
        <h1>How would you like to continue?</h1>
        <p>Guests can talk with Harmony immediately. Students and counsellors can sign in to access anonymous identities, bookings, and human-support messages.</p>
      </div>
      <div className="entry-options">
        <button className="entry-option guest" onClick={onGuest}>
          <span><Icon name="chat" size={25}/></span>
          <div><small>NO ACCOUNT NEEDED</small><strong>Continue as a guest</strong><p>Go directly to Harmony’s AI support chat.</p></div>
          <Icon name="arrow" size={20}/>
        </button>
        <button className="entry-option account" onClick={onAccount}>
          <span><Icon name="users" size={25}/></span>
          <div><small>STUDENT OR COUNSELLOR</small><strong>Sign in or create an account</strong><p>Access bookings, counsellor tools, and messages.</p></div>
          <Icon name="arrow" size={20}/>
        </button>
      </div>
      <div className="entry-privacy"><Icon name="shield" size={17}/><span>Students receive a randomly generated Harmony alias for counselling interactions.</span></div>
    </section>
  </main>;
}

function Home({ onAI, onTherapist }) {
  return <main>
    <section className="hero">
      <div className="orb orb-one"/><div className="orb orb-two"/>
      <div className="eyebrow"><span>●</span> A calmer space, whenever you need it</div>
      <h1>You don’t have to<br/>carry it <em>alone.</em></h1>
      <p className="hero-copy">Anonymous first-step support, developed in support of the HTU Guidance and Counselling Centre.</p>
      <div className="choice-cards">
        <button className="choice-card ai-card" onClick={onAI}>
          <span className="choice-icon"><Icon name="chat" size={27}/></span>
          <span className="choice-content"><small>AVAILABLE 24/7</small><strong>Talk with Harmony</strong><span>Share what’s on your mind and get thoughtful, private support in the moment.</span><b>Start chatting <Icon name="arrow" size={17}/></b></span>
        </button>
        <button className="choice-card human-card" onClick={onTherapist}>
          <span className="choice-icon"><Icon name="users" size={27}/></span>
          <span className="choice-content"><small>HUMAN SUPPORT</small><strong>Connect with a therapist</strong><span>Speak one-to-one with a qualified professional who’s here to listen.</span><b>Find a therapist <Icon name="arrow" size={17}/></b></span>
        </button>
      </div>
      <div className="trust-row"><span><Icon name="lock" size={16}/> Private & secure</span><span><Icon name="shield" size={16}/> Judgment-free</span><span><Icon name="clock" size={16}/> Here when you need us</span></div>
    </section>

    <section className="how">
      <div className="section-label">HOW SOLACE HELPS</div>
      <h2>Support that meets you<br/><em>where you are.</em></h2>
      <div className="steps">
        <article><span>01</span><div className="step-icon coral"><Icon name="chat" size={25}/></div><h3>Start where you are</h3><p>No forms. No pressure. Just choose how you’d like to talk and begin in your own words.</p></article>
        <article><span>02</span><div className="step-icon purple"><Icon name="heart" size={25}/></div><h3>Feel truly heard</h3><p>Talk openly in a space designed to be warm, patient, and free from judgment.</p></article>
        <article><span>03</span><div className="step-icon green"><Icon name="arrow" size={25}/></div><h3>Find a way forward</h3><p>Take a breath, understand what you’re feeling, and discover small next steps that feel right.</p></article>
      </div>
    </section>

    <section className="safety">
      <div className="safety-icon"><Icon name="shield" size={27}/></div>
      <div><h3>HTU support comes first when it is safe to wait</h3><p>Contact the HTU Guidance and Counselling Office through the university switchboard on 030 290 5009. If there is immediate danger, call Ghana emergency services on 112 without waiting.</p></div>
      <a href="tel:+233302905009">Call HTU <Icon name="arrow" size={16}/></a>
    </section>
  </main>;
}

function AIChat({ messages, message, setMessage, sendMessage, isReplying, profile, saveWarning, conversations, conversationId, switchingConversation, onNewChat, onOpenConversation, onRenameConversation, onDeleteConversation, onClearChat, onTherapist }) {
  const messagesRef = useRef(null);
  const messagesEndRef = useRef(null);
  const [renamingId, setRenamingId] = useState('');
  const [renameValue, setRenameValue] = useState('');
  const [historyError, setHistoryError] = useState('');
  useEffect(() => {
    const container = messagesRef.current;
    if (container) container.scrollTo({ top: container.scrollHeight, behavior: 'smooth' });
  }, [messages, isReplying]);

  const beginRename = item => { setRenamingId(item.id); setRenameValue(item.title || 'Harmony conversation'); setHistoryError(''); };
  const saveRename = async event => {
    event.preventDefault();
    try { await onRenameConversation(renamingId, renameValue); setRenamingId(''); }
    catch (caught) { setHistoryError(caught.message || 'Could not rename this chat.'); }
  };
  const removeConversation = async idValue => {
    setHistoryError('');
    try { await onDeleteConversation(idValue); }
    catch (caught) { setHistoryError(caught.message || 'Could not delete this chat.'); }
  };

  return <main className="chat-page">
    <section className="chat-shell">
      <aside className="chat-aside">
        <div className="assistant-avatar"><Icon name="heart" size={30}/></div>
        <h2>Harmony</h2><span className="online"><i/> Here with you</span>
        {profile?.alias && <div className="chat-identity"><small>YOUR PRIVATE NAME</small><strong>{profile.alias}</strong></div>}
        <button className="new-chat-button" onClick={onNewChat}>+ New conversation</button>
        {profile && <div className="conversation-history"><small>RECENT CONVERSATIONS</small>{conversations.length === 0 && <span>No saved chats yet</span>}{conversations.map(item => <div key={item.id} className={`history-row ${item.id === conversationId ? 'active' : ''}`}>{renamingId === item.id ? <form onSubmit={saveRename}><input value={renameValue} onChange={event => setRenameValue(event.target.value)} maxLength="60" autoFocus aria-label="Conversation name"/><button type="submit" aria-label="Save conversation name">Save</button><button type="button" onClick={() => setRenamingId('')} aria-label="Cancel rename">Cancel</button></form> : <><button className="history-open" onClick={() => onOpenConversation(item.id)} title={item.title}><b>{item.title || 'Harmony conversation'}</b><time>{new Date(item.updatedAt).toLocaleDateString()}</time></button><div className="history-actions"><button onClick={() => beginRename(item)} aria-label={`Rename ${item.title || 'conversation'}`}>✎</button><button onClick={() => removeConversation(item.id)} aria-label={`Delete ${item.title || 'conversation'}`}>×</button></div></>}</div>)}{historyError && <span className="history-error">{historyError}</span>}</div>}
        <details className="ai-guidance"><summary>AI guidance</summary><p>Harmony is guided to focus on emotional wellbeing, coping, relationships, difficult experiences, and finding human support. It does not diagnose, prescribe medication, answer unrelated trivia, or replace professional or emergency care.</p></details>
        <p>A private space to pause, reflect, and talk through whatever you’re carrying.</p>
        <div className="aside-note"><Icon name="lock" size={17}/><span><strong>Your privacy matters</strong>Conversations are kept secure and confidential.</span></div>
        <button onClick={onTherapist}><Icon name="users" size={18}/> Prefer a human therapist?</button>
      </aside>
      <div className="ai-chat-main" style={{ position: 'relative' }}>
        <div className="chat-header"><div><strong>{profile?.alias ? `Chatting as ${profile.alias}` : 'Guest conversation'}</strong><span>{saveWarning || (profile ? 'Saved privately to your Harmony account' : 'This guest chat is not connected to an account')}</span></div><div className="chat-header-actions">{profile && <select className="mobile-history-select" value={conversationId || ''} onChange={event => event.target.value ? onOpenConversation(event.target.value) : onNewChat()} aria-label="Choose conversation"><option value="">New chat</option>{conversations.map(item => <option key={item.id} value={item.id}>{item.title || 'Harmony conversation'}</option>)}</select>}<button className="header-new-chat" onClick={onNewChat}>New</button><button className="clear-chat-button" onClick={onClearChat}>{conversationId ? 'Delete chat' : 'Clear'}</button></div></div>
        <div className="ai-messages" ref={messagesRef} aria-live="polite">
          {switchingConversation && <div className="conversation-loading" role="status"><span/><span/><span/><p>Opening conversation…</p></div>}
          <div className="day-label">TODAY</div>
          {messages.map((item, i) => <div key={i} className={`message-row ${item.from}`}>
            {item.from === 'bot' && <span className="tiny-avatar"><Icon name="heart" size={15}/></span>}
            <div className="bubble">{item.text}</div>
          </div>)}
          {isReplying && <div className="message-row bot"><span className="tiny-avatar"><Icon name="heart" size={15}/></span><div className="bubble typing" aria-label="Harmony is responding"><i/><i/><i/></div></div>}
          <div ref={messagesEndRef} aria-hidden="true" />
        </div>
        <form className="ai-composer" onSubmit={sendMessage}>
          <textarea value={message} onChange={e => setMessage(e.target.value)} onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) sendMessage(e); }} placeholder="Type what's on your mind..." aria-label="Your message" rows="1"/>
          <button type="submit" aria-label="Send message"><Icon name="send" size={19}/></button>
          <small>Campus support: HTU 030 290 5009. Immediate danger: call 112.</small>
        </form>
      </div>
    </section>
  </main>;
}

function AuthScreen({ onDone, onProfile }) {
  const [mode, setMode] = useState(auth?.currentUser && !auth.currentUser.emailVerified ? 'verify' : 'signin');
  const [accountType, setAccountType] = useState('student');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [verificationEmail, setVerificationEmail] = useState(auth?.currentUser?.email || '');

  const submit = async (event) => {
    event.preventDefault();
    if (!firebaseReady) {
      setError('Firebase is not configured yet. Add the REACT_APP_FIREBASE values to .env.');
      return;
    }
    const form = new FormData(event.currentTarget);
    const email = String(form.get('email') || '');
    const password = String(form.get('password') || '');
    setBusy(true);
    setError('');
    setNotice('');
    try {
      if (mode === 'signin') {
        const credential = await signInUser(auth, email, password);
        if (!credential.user.emailVerified) {
          setVerificationEmail(credential.user.email || email);
          setMode('verify');
          return;
        }
        let signedInProfile;
        try { signedInProfile = await apiRequest('/api/me'); }
        catch { signedInProfile = await apiRequest('/api/profile/sync', { method: 'POST', body: JSON.stringify({ displayName: 'Harmony member', accountType: 'student' }) }); }
        onProfile(signedInProfile);
        onDone(signedInProfile);
        return;
      }

      if (password !== form.get('confirmPassword')) throw new Error('The passwords do not match.');
      const displayName = accountType === 'student' ? 'Harmony member' : String(form.get('displayName') || '');
      const pendingProfile = { displayName, accountType, schoolId: String(form.get('schoolId') || '') };
      window.sessionStorage.setItem('harmony-pending-profile', JSON.stringify(pendingProfile));
      const created = await createHarmonyUser({
        auth,
        displayName,
        email,
        password
      });
      setVerificationEmail(created.normalizedEmail);
      setMode('verify');
    } catch (caught) {
      setError(getAuthErrorMessage(caught));
    } finally {
      setBusy(false);
    }
  };

  const finishVerification = async () => {
    setBusy(true); setError(''); setNotice('');
    try {
      const user = await refreshSignedInUser(auth.currentUser);
      if (!user.emailVerified) throw new Error('The email is not verified yet. Open the link in your inbox, then try again.');
      let pendingProfile = { displayName: 'Harmony member', accountType: 'student', schoolId: '' };
      try { pendingProfile = JSON.parse(window.sessionStorage.getItem('harmony-pending-profile')) || pendingProfile; } catch {}
      const profile = await apiRequest('/api/profile/sync', { method: 'POST', body: JSON.stringify(pendingProfile) });
      window.sessionStorage.removeItem('harmony-pending-profile');
      onProfile(profile);
      if (profile.role === 'applicant') setSubmitted(true);
      else { window.sessionStorage.setItem('harmony-new-alias', profile.alias); onDone(profile); }
    } catch (caught) { setError(getAuthErrorMessage(caught)); }
    finally { setBusy(false); }
  };

  const resendVerification = async () => {
    setBusy(true); setError(''); setNotice('');
    try { await resendVerificationEmail(auth.currentUser); setNotice('A new verification link has been sent. Check your inbox and spam folder.'); }
    catch (caught) { setError(getAuthErrorMessage(caught)); }
    finally { setBusy(false); }
  };

  const resetPassword = async (event) => {
    if (!firebaseReady) {
      setError('Firebase is not configured yet. Add the REACT_APP_FIREBASE values to .env.');
      return;
    }
    const form = event.currentTarget.closest('.auth-card').querySelector('form');
    setError('');
    setNotice('');
    try {
      await requestPasswordReset(auth, form.elements.email.value);
      setNotice('If an account exists for that address, Firebase will send password-reset instructions.');
    } catch (caught) {
      setError(getAuthErrorMessage(caught));
    }
  };

  if (submitted) return <main className="auth-page"><section className="auth-card auth-success">
    <span><Icon name="check" size={28}/></span>
    <h1>Verification submitted</h1>
    <p>An authorised HTU administrator must review your school ID before counsellor access is enabled. You can sign in, but no counselling cases will be visible while your application is pending.</p>
    <button onClick={() => onDone()}>Return home</button>
  </section></main>;

  if (mode === 'verify') return <main className="auth-page"><section className="auth-card auth-success">
    <span><Icon name="shield" size={28}/></span>
    <h1>Verify your email</h1>
    <p>We sent a secure verification link to <strong>{verificationEmail}</strong>. Open it, then return here to finish creating your private Harmony profile.</p>
    {error && <div className="form-error" role="alert">{error}</div>}
    {notice && <div className="form-notice" role="status">{notice}</div>}
    <button disabled={busy} onClick={finishVerification}>{busy ? 'Checking…' : 'I have verified my email'}</button>
    <button type="button" className="guest-link" disabled={busy} onClick={resendVerification}>Resend verification link</button>
    <button type="button" className="guest-link" onClick={onDone}>Continue as guest</button>
  </section></main>;

  return <main className="auth-page"><section className="auth-card">
    <div className="section-label">HTU HARMONY</div>
    <h1>{mode === 'signin' ? 'Welcome back.' : 'Create your account.'}</h1>
    <p>{mode === 'signin' ? 'Sign in to keep your support history connected to you.' : 'Students can start immediately. Counsellor accounts require school verification.'}</p>
    <div className="auth-tabs">
      <button className={mode === 'signin' ? 'active' : ''} onClick={() => setMode('signin')}>Sign in</button>
      <button className={mode === 'signup' ? 'active' : ''} onClick={() => setMode('signup')}>Sign up</button>
    </div>
    <form onSubmit={submit}>
      {mode === 'signup' && <>
        <label>Account type<select value={accountType} onChange={e => setAccountType(e.target.value)}>
          <option value="student">HTU student</option>
          <option value="staff_counsellor">HTU counselling team</option>
          <option value="student_counsellor">HTU student counsellor</option>
        </select></label>
        {accountType !== 'student' && <label>Official name<input name="displayName" required autoComplete="name"/></label>}
      </>}
      <label>Email address<input name="email" type="email" required autoComplete="email"/></label>
      <label>Password<input name="password" type="password" minLength="8" required autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}/></label>
      {mode === 'signup' && <label>Confirm password<input name="confirmPassword" type="password" minLength="8" required autoComplete="new-password"/></label>}
      {mode === 'signup' && accountType !== 'student' && <>
        <label>HTU staff or student ID<input name="schoolId" required/></label>
        <div className="verification-note"><Icon name="shield" size={18}/><span>The HTU counselling lead will verify this ID before counsellor access is granted.</span></div>
      </>}
      {error && <div className="form-error" role="alert">{error}</div>}
      {notice && <div className="form-notice" role="status">{notice}</div>}
      <button type="submit" disabled={busy}>{busy ? 'Please wait…' : mode === 'signin' ? 'Sign in' : 'Create account'}</button>
    </form>
    {mode === 'signin' && <button type="button" className="guest-link" onClick={resetPassword}>Forgot password?</button>}
    <button className="guest-link" onClick={onDone}>Continue as guest</button>
  </section></main>;
}

/* Legacy Firestore screens retained in repository history; replaced by local API screens below.
function Therapist({ onAI }) {
  const [requested, setRequested] = useState(false);
  const [therapists, setTherapists] = useState([]);
  const [requestState, setRequestState] = useState(null);
  useEffect(() => {
    fetch(apiUrl('/api/therapists')).then(response => response.ok ? response.json() : []).then(setTherapists).catch(() => setTherapists([]));
  }, []);
  const submitRequest = async (event) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    try {
      const response = await fetch(apiUrl('/api/support-requests'), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ topic: form.get('topic'), timing: form.get('timing'), therapistId: form.get('therapistId') || null }) });
      if (!response.ok) throw new Error();
      setRequestState(await response.json()); setRequested(true);
    } catch { setRequestState({ status: 'offline' }); setRequested(true); }
  };
  return <main className="therapist-page">
    <section className="therapist-intro">
      <div className="therapist-art"><div className="person p1">AM</div><div className="person p2">JL</div><div className="person p3">SK</div></div>
      <div>
        <div className="eyebrow"><span>●</span> HUMAN SUPPORT</div>
        <h1>Sometimes, you just need<br/>a <em>real person.</em></h1>
        <p>Connect with a qualified therapist in a private one-to-one chat. No judgment, no pressure — just someone ready to listen.</p>
        <div className="therapist-points"><span><Icon name="check"/> Licensed, verified professionals</span><span><Icon name="check"/> Confidential conversations</span><span><Icon name="check"/> Choose who feels right for you</span></div>
      </div>
    </section>
    <section className="request-card">
      {!requested ? <><div><div className="section-label">GET CONNECTED</div><h2>Tell us what you need.</h2><p>We’ll use this to find an available therapist who suits your preferences.</p></div>
      <form onSubmit={submitRequest}>
        <label>What would you like support with?<select name="topic" required defaultValue=""><option value="" disabled>Choose a topic</option><option>Anxiety or stress</option><option>Low mood or depression</option><option>Grief or loss</option><option>Relationships</option><option>Trauma</option><option>Something else</option></select></label>
        <label>When would you like to talk?<select name="timing"><option>As soon as possible</option><option>Later today</option><option>Schedule for another day</option></select></label>
        <label>Preferred therapist<select name="therapistId"><option value="">Match me automatically</option>{therapists.map(t => <option key={t.id} value={t.id}>{t.name} — {t.nextAvailable}</option>)}</select></label>
        <button type="submit">Find an available therapist <Icon name="arrow" size={17}/></button>
        <small><Icon name="lock" size={14}/> Your information is private and secure.</small>
      </form></> : <div className="request-success"><span><Icon name="check" size={30}/></span><h2>{requestState?.status === 'offline' ? 'The local API is offline.' : 'Your request is in.'}</h2><p>{requestState?.status === 'matched' ? 'An available therapist has been matched to your request. The secure live-chat room is the next feature we’ll connect.' : requestState?.status === 'offline' ? 'Start the API with npm run api, then submit your request again.' : 'You’re in the support queue. We’ll show your position and estimated wait when real-time messaging is connected.'}</p><button onClick={onAI}>Talk with Harmony while you wait</button></div>}
    </section>
  </main>;
}

function CounsellorWorkspace({ profile }) {
  const [requests, setRequests] = useState([]);
  const [status, setStatus] = useState(firebaseReady ? 'loading' : 'unconfigured');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!firebaseReady || !auth.currentUser) return undefined;
    const requestsQuery = query(
      collection(db, 'supportRequests'),
      where('status', 'in', ['waiting', 'matched']),
      orderBy('createdAt', 'asc')
    );
    return onSnapshot(requestsQuery, snapshot => {
      setRequests(snapshot.docs.map(item => ({ id: item.id, ...item.data() })));
      setStatus('ready');
    }, caught => {
      setError(caught.message || 'The support queue could not be loaded.');
      setStatus('error');
    });
  }, []);

  const claimRequest = async (requestId) => {
    setError('');
    try {
      const requestRef = doc(db, 'supportRequests', requestId);
      await runTransaction(db, async transaction => {
        const snapshot = await transaction.get(requestRef);
        if (!snapshot.exists()) throw new Error('This request no longer exists.');
        if (!['waiting', 'matched'].includes(snapshot.data().status)) {
          throw new Error('Another counsellor has already taken this request.');
        }
        transaction.update(requestRef, {
          status: 'assigned',
          counsellorId: auth.currentUser.uid,
          assignedAt: serverTimestamp()
        });
      });
    } catch (caught) {
      setError(caught.message || 'The request could not be assigned.');
    }
  };

  return <main className="workspace-page">
    <section className="workspace-card">
      <div className="section-label">VERIFIED COUNSELLOR</div>
      <h1>Support queue</h1>
      <p>Review waiting requests and accept only the cases you are available to support.</p>
      {status === 'unconfigured' && <div className="workspace-notice">Firebase is not configured. Add the Firebase values to <code>.env</code> to load the queue.</div>}
      {status === 'loading' && <div className="workspace-notice">Loading support requests…</div>}
      {error && <div className="form-error" role="alert">{error}</div>}
      {status === 'ready' && requests.length === 0 && <div className="workspace-empty"><Icon name="check" size={28}/><h2>No requests are waiting</h2><p>The queue will update automatically.</p></div>}
      <div className="workspace-list">
        {requests.map(request => <article key={request.id}>
          <div><small>{request.timing || 'Timing not specified'}</small><h2>{request.topic || 'General support'}</h2><p>Status: {request.status}</p></div>
          <button onClick={() => claimRequest(request.id)}>Accept request</button>
        </article>)}
      </div>
    </section>
  </main>;
}

function AdminReview() {
  const [applications, setApplications] = useState([]);
  const [status, setStatus] = useState(firebaseReady ? 'loading' : 'unconfigured');
  const [error, setError] = useState('');
  const [reviewing, setReviewing] = useState('');

  const loadApplications = async () => {
    if (!firebaseReady || !auth.currentUser) return;
    setStatus('loading');
    setError('');
    try {
      const token = await auth.currentUser.getIdToken();
      const response = await fetch(apiUrl('/api/admin/counsellor-applications'), {
        headers: { Authorization: `Bearer ${token}` }
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Applications could not be loaded.');
      setApplications(result);
      setStatus('ready');
    } catch (caught) {
      setError(caught.message || 'Applications could not be loaded.');
      setStatus('error');
    }
  };

  useEffect(() => { loadApplications(); }, []);

  const review = async (applicationId, decision) => {
    setReviewing(applicationId);
    setError('');
    try {
      const token = await auth.currentUser.getIdToken();
      const response = await fetch(apiUrl(`/api/admin/counsellor-applications/${applicationId}/${decision}`), {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` }
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'The review could not be saved.');
      setApplications(current => current.filter(item => item.id !== applicationId));
    } catch (caught) {
      setError(caught.message || 'The review could not be saved.');
    } finally {
      setReviewing('');
    }
  };

  return <main className="workspace-page">
    <section className="workspace-card">
      <div className="section-label">HTU ADMINISTRATION</div>
      <h1>Counsellor verification</h1>
      <p>Confirm each applicant with the HTU Guidance and Counselling Office before granting access.</p>
      {status === 'unconfigured' && <div className="workspace-notice">Firebase Admin is not configured for this environment.</div>}
      {status === 'loading' && <div className="workspace-notice">Loading pending applications…</div>}
      {error && <div className="form-error" role="alert">{error}</div>}
      {status === 'ready' && applications.length === 0 && <div className="workspace-empty"><Icon name="check" size={28}/><h2>No applications need review</h2><p>New submissions will appear here.</p></div>}
      <div className="workspace-list">
        {applications.map(application => <article key={application.id}>
          <div><small>{application.role?.replace('_', ' ')}</small><h2>{application.displayName}</h2><p>{application.email} · HTU ID: {application.schoolId}</p></div>
          <div className="review-actions">
            <button className="reject" disabled={reviewing === application.id} onClick={() => review(application.id, 'reject')}>Reject</button>
            <button disabled={reviewing === application.id} onClick={() => review(application.id, 'approve')}>Approve</button>
          </div>
        </article>)}
      </div>
    </section>
  </main>;
}

*/

function Therapist({ profile, onAuth, onInbox }) {
  const [counsellors, setCounsellors] = useState([]);
  const [selectedId, setSelectedId] = useState('');
  const [error, setError] = useState('');
  const [booking, setBooking] = useState(null);
  useEffect(() => { apiRequest('/api/therapists').then(setCounsellors).catch(() => setError('Counsellor availability is temporarily unavailable.')); }, []);
  const selected = counsellors.find(item => item.id === selectedId);
  const book = async event => {
    event.preventDefault();
    if (!profile) return onAuth();
    const form = new FormData(event.currentTarget);
    setError('');
    try {
      const result = await apiRequest('/api/bookings', { method: 'POST', body: JSON.stringify({ counsellorId: selectedId, slotId: form.get('slotId'), topic: form.get('topic'), note: form.get('note') }) });
      setBooking(result);
    } catch (caught) { setError(caught.message); }
  };
  return <main className="booking-page">
    <section className="booking-hero"><div><span className="htu-badge">HTU GUIDANCE &amp; COUNSELLING CENTRE</span><h1>Book a safe conversation.</h1><p>Your counsellor sees your randomly generated Harmony name—not your student identity. Choose a verified counsellor and a time that works for you.</p></div><div className="privacy-card"><Icon name="shield" size={28}/><strong>Anonymous by design</strong><span>{profile?.alias || 'Sign up to receive a private Harmony name'}</span></div></section>
    {booking ? <section className="booking-confirm"><Icon name="check" size={32}/><h2>Your session is confirmed</h2><p>{new Date(booking.start).toLocaleString()} with {booking.counsellorName}. You will appear as <strong>{booking.studentAlias}</strong>.</p><button onClick={onInbox}>Open messages</button></section> : <section className="booking-layout">
      <div className="counsellor-grid">{counsellors.length ? counsellors.map(person => <button type="button" key={person.id} className={`counsellor-card ${selectedId === person.id ? 'selected' : ''}`} onClick={() => setSelectedId(person.id)}><span className="counsellor-avatar">{person.name?.split(' ').map(word => word[0]).join('').slice(0,2)}</span><span><b>{person.name}</b><small>{person.title}</small><em>{person.slots.length} available time{person.slots.length === 1 ? '' : 's'}</em></span></button>) : <div className="workspace-notice">No approved counsellors have published availability yet.</div>}</div>
      <form className="booking-form" onSubmit={book}><h2>Session details</h2><label>Support area<select name="topic" required defaultValue=""><option value="" disabled>Select a topic</option><option>Anxiety or stress</option><option>Low mood</option><option>Academic pressure</option><option>Relationships</option><option>Grief or loss</option><option>Something else</option></select></label><label>Available time<select name="slotId" required defaultValue=""><option value="" disabled>{selected ? 'Choose a time' : 'Select a counsellor first'}</option>{selected?.slots.map(slot => <option key={slot.id} value={slot.id}>{new Date(slot.start).toLocaleString()} – {new Date(slot.end).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</option>)}</select></label><label>Optional note<textarea name="note" rows="3" maxLength="500" placeholder="Share only what you are comfortable sharing."/></label>{error && <div className="form-error">{error}</div>}<button type="submit" disabled={!selectedId}>{profile ? 'Confirm anonymous booking' : 'Sign in to book'}</button></form>
    </section>}
  </main>;
}

function CounsellorWorkspace({ profile }) {
  const [error, setError] = useState('');
  const [saved, setSaved] = useState('');
  const [slots, setSlots] = useState([]);
  const [publishing, setPublishing] = useState(false);
  const [deletingSlot, setDeletingSlot] = useState('');
  const [loadingSlots, setLoadingSlots] = useState(true);
  const loadSlots = useCallback(async () => { try { setSlots(await apiRequest('/api/counsellor/availability')); } catch (caught) { setError(caught.message); } finally { setLoadingSlots(false); } }, []);
  useEffect(() => { loadSlots(); }, [loadSlots]);
  const addSlot = async event => {
    event.preventDefault(); const formElement = event.currentTarget; const form = new FormData(formElement); setError(''); setSaved(''); setPublishing(true);
    try { await apiRequest('/api/counsellor/availability', { method: 'POST', body: JSON.stringify({ start: new Date(form.get('start')).toISOString(), end: new Date(form.get('end')).toISOString() }) }); formElement.reset(); setSaved('Availability published. Students can now book this time.'); await loadSlots(); }
    catch (caught) { setError(caught.message); }
    finally { setPublishing(false); }
  };
  const deleteSlot = async slot => {
    if (slot.status !== 'open' || !window.confirm('Remove this availability slot? Students will no longer be able to book it.')) return;
    setDeletingSlot(slot.id); setError(''); setSaved('');
    try { await apiRequest(`/api/counsellor/availability/${slot.id}`, { method: 'DELETE' }); setSlots(current => current.filter(item => item.id !== slot.id)); setSaved('Availability slot removed.'); }
    catch (caught) { setError(caught.message); }
    finally { setDeletingSlot(''); }
  };
  return <main className="workspace-page"><section className="workspace-card"><div className="section-label">HTU COUNSELLOR PORTAL</div><h1>Availability &amp; sessions</h1><p>Publish appointment windows, respond to anonymous students, and escalate cases when senior support is needed.</p><form className="availability-form" onSubmit={addSlot}><label>Available from<input name="start" type="datetime-local" required disabled={publishing}/></label><label>Available until<input name="end" type="datetime-local" required disabled={publishing}/></label><button disabled={publishing}>{publishing ? 'Publishing…' : 'Publish availability'}</button></form>{error && <div className="form-error" role="alert">{error}</div>}{saved && <div className="form-notice" role="status">{saved}</div>}{loadingSlots ? <div className="workspace-notice" role="status">Loading availability…</div> : <div className="slot-strip">{slots.map(slot => <span key={slot.id} className={slot.status}><b>{new Date(slot.start).toLocaleDateString()}</b>{new Date(slot.start).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}<small>{slot.status}</small>{slot.status === 'open' && <button type="button" className="slot-delete" onClick={() => deleteSlot(slot)} disabled={deletingSlot === slot.id} aria-label={`Remove availability on ${new Date(slot.start).toLocaleDateString()}`}>{deletingSlot === slot.id ? 'Removing…' : 'Remove'}</button>}</span>)}</div>}<SupportInbox embedded profile={profile}/></section></main>;
}

function SupportInbox({ profile, onAuth, onTherapist, embedded = false }) {
  const [conversations, setConversations] = useState([]);
  const [activeId, setActiveId] = useState('');
  const [messages, setMessages] = useState([]);
  const [pendingMessages, setPendingMessages] = useState([]);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [loadingThreads, setLoadingThreads] = useState(true);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [error, setError] = useState('');
  const [recording, setRecording] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [sendingVoice, setSendingVoice] = useState(false);
  const recorderRef = useRef(null);
  const chunksRef = useRef([]);
  const messagesPaneRef = useRef(null);
  const shouldAutoScrollRef = useRef(true);
  const updateAutoScrollPreference = useCallback(() => {
    const pane = messagesPaneRef.current;
    if (!pane) {
      shouldAutoScrollRef.current = true;
      return;
    }
    shouldAutoScrollRef.current = pane.scrollHeight - pane.scrollTop - pane.clientHeight < 90;
  }, []);
  const loadConversations = useCallback(async () => { try { const result = await apiRequest('/api/conversations'); setConversations(result); setActiveId(current => current || result[0]?.id || ''); } catch (caught) { setError(caught.message); } finally { setLoadingThreads(false); } }, []);
  const loadMessages = useCallback(async idValue => {
    if (!idValue) return;
    const keepAtBottom = shouldAutoScrollRef.current;
    try {
      setMessages(await apiRequest(`/api/conversations/${idValue}/messages`));
      if (keepAtBottom) {
        requestAnimationFrame(() => {
          const currentPane = messagesPaneRef.current;
          if (currentPane) currentPane.scrollTop = currentPane.scrollHeight;
        });
      }
    } catch (caught) {
      setError(caught.message);
    } finally {
      setLoadingMessages(false);
    }
  }, []);
  useEffect(() => { if (!auth?.currentUser) return undefined; loadConversations(); const timer = setInterval(loadConversations, 5000); return () => clearInterval(timer); }, [loadConversations]);
  useEffect(() => { setMessages([]); setPendingMessages([]); setLoadingMessages(Boolean(activeId)); loadMessages(activeId); const timer = setInterval(() => loadMessages(activeId), 2500); return () => clearInterval(timer); }, [activeId, loadMessages]);
  const send = async payload => { if (!activeId) return false; setError(''); try { await apiRequest(`/api/conversations/${activeId}/messages`, { method: 'POST', body: JSON.stringify(payload) }); await Promise.all([loadMessages(activeId), loadConversations()]); return true; } catch (caught) { setError(caught.message); return false; } };
  const sendText = async event => { event.preventDefault(); const textValue = draft.trim(); if (!textValue || sending || !activeId) return; const temporaryId = `pending-${Date.now()}`; setDraft(''); setSending(true); setError(''); shouldAutoScrollRef.current = true; setPendingMessages(current => [...current, { id: temporaryId, senderId: auth.currentUser.uid, senderName: profile?.publicName || profile?.alias || 'You', type: 'text', text: textValue, createdAt: new Date().toISOString(), pending: true }]); requestAnimationFrame(() => { const pane = messagesPaneRef.current; if (pane) pane.scrollTop = pane.scrollHeight; }); try { await apiRequest(`/api/conversations/${activeId}/messages`, { method: 'POST', body: JSON.stringify({ text: textValue }) }); const refreshedMessages = await apiRequest(`/api/conversations/${activeId}/messages`); setMessages(refreshedMessages); setPendingMessages(current => current.filter(item => item.id !== temporaryId)); await loadConversations(); requestAnimationFrame(() => { const pane = messagesPaneRef.current; if (pane) pane.scrollTop = pane.scrollHeight; }); } catch (caught) { setPendingMessages(current => current.filter(item => item.id !== temporaryId)); setDraft(current => current || textValue); setError(caught.message); } finally { setSending(false); } };
  const toggleRecording = async () => {
    if (recording) { recorderRef.current?.stop(); return; }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream); chunksRef.current = []; recorderRef.current = recorder;
      recorder.ondataavailable = event => { if (event.data.size) chunksRef.current.push(event.data); };
      recorder.onstop = () => {
        setRecording(false); setRecordingSeconds(0); stream.getTracks().forEach(track => track.stop());
        const blob = new Blob(chunksRef.current, { type: recorder.mimeType || 'audio/webm' });
        if (!blob.size) return;
        const reader = new FileReader();
        reader.onloadend = async () => { setSendingVoice(true); await send({ audioData: reader.result }); setSendingVoice(false); };
        reader.readAsDataURL(blob);
      };
      recorder.start(); setRecordingSeconds(0); setRecording(true);
    } catch { setError('Microphone access was not granted or is unavailable in this browser.'); }
  };
  useEffect(() => {
    if (!recording) return undefined;
    const timer = setInterval(() => setRecordingSeconds(current => current + 1), 1000);
    return () => clearInterval(timer);
  }, [recording]);
  const escalate = async () => { try { await apiRequest(`/api/conversations/${activeId}/escalate`, { method: 'POST', body: '{}' }); await loadConversations(); await loadMessages(activeId); } catch (caught) { setError(caught.message); } };
  const endSession = async () => {
    if (!activeId || !window.confirm('End this counselling session? The conversation will become read-only.')) return;
    try { await apiRequest(`/api/conversations/${activeId}/end`, { method: 'POST', body: '{}' }); await loadConversations(); await loadMessages(activeId); }
    catch (caught) { setError(caught.message); }
  };
  if (!auth?.currentUser && !embedded) return <main className="workspace-page"><section className="workspace-card"><div className="workspace-empty"><Icon name="lock"/><h2>Sign in to see your messages</h2><button onClick={onAuth}>Sign in</button></div></section></main>;
  const active = conversations.find(item => item.id === activeId);
  const visibleMessages = [...messages, ...pendingMessages.filter(pending => !messages.some(message => message.senderId === pending.senderId && message.text === pending.text && Math.abs(new Date(message.createdAt) - new Date(pending.createdAt)) < 30000))];
  const content = <div className="messenger-shell">
    <aside className="thread-list"><header><strong>Harmony messages</strong><small>HTU Counselling Centre</small></header>
      {loadingThreads && <div className="inbox-status" role="status">Loading conversations…</div>}
      {!loadingThreads && conversations.length === 0 && <div className="inbox-status">No booked conversations yet.</div>}
      {conversations.map(thread => <button key={thread.id} className={activeId === thread.id ? 'active' : ''} onClick={() => setActiveId(thread.id)}><span className="thread-avatar"><Icon name="users" size={18}/></span><span><b>{profile?.role === 'student' ? thread.booking?.counsellorName : thread.booking?.studentAlias}</b><small>{thread.latestMessage?.type === 'audio' ? 'Voice note' : thread.latestMessage?.text || thread.booking?.topic}</small></span><time>{thread.latestMessage ? new Date(thread.latestMessage.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}</time></button>)}
    </aside>
    <section className="human-chat"><header><div><strong>{active?.booking?.topic || 'Select a conversation'}</strong><small>{active?.status || ''}</small></div>{['counsellor', 'senior_counsellor'].includes(profile?.role) && activeId && active?.status !== 'closed' && <>{profile?.role === 'counsellor' && <button className="escalate-button" onClick={escalate}>Escalate to senior</button>}<button className="escalate-button" onClick={endSession}>End session</button></>}</header>
      <div className="human-messages" ref={messagesPaneRef} onScroll={updateAutoScrollPreference}>{loadingMessages && visibleMessages.length === 0 && <div className="inbox-status" role="status">Loading messages…</div>}{visibleMessages.map(message => <div key={message.id} className={`human-message ${message.senderId === auth?.currentUser?.uid ? 'mine' : ''} ${message.type === 'system' ? 'system' : ''} ${message.pending ? 'pending' : ''}`}><small>{message.senderName}</small>{message.type === 'audio' ? <audio controls src={message.audioData}/> : <p>{message.text}</p>}<time>{message.pending ? 'Sending…' : new Date(message.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</time></div>)}{profile?.role === 'student' && active?.status === 'closed' && onTherapist && <div className="follow-up-card"><strong>This session has ended</strong><span>Need more support? Book a new session to continue the conversation.</span><button onClick={onTherapist}>Book a follow-up session</button></div>}</div>
      <form className="human-composer" onSubmit={sendText}>{(recording || sendingVoice) && <div className={`voice-status ${recording ? 'is-recording' : 'is-sending'}`} role="status"><span className="voice-dot"/>{recording ? <><strong>Recording</strong><time>{String(Math.floor(recordingSeconds / 60)).padStart(2, '0')}:{String(recordingSeconds % 60).padStart(2, '0')}</time><small>Tap the microphone button to stop</small></> : <strong>Sending voice note…</strong>}</div>}<button type="button" className={recording ? 'recording' : ''} onClick={toggleRecording} disabled={sending || sendingVoice || !activeId || active?.status === 'closed'} aria-label={recording ? 'Stop recording' : 'Record voice note'}>{recording ? '■' : '🎤'}</button><input name="message" value={draft} onChange={event => setDraft(event.target.value)} placeholder={!activeId ? 'Select a conversation to begin' : active?.status === 'closed' ? 'Session ended' : sendingVoice ? 'Sending voice note…' : sending ? 'Sending… you can keep typing' : 'Type a message'} autoComplete="off" disabled={!activeId || sendingVoice || active?.status === 'closed'}/><button type="submit" disabled={!activeId || active?.status === 'closed' || sendingVoice || sending || !draft.trim()} aria-label={sending ? 'Sending message' : 'Send message'}>{sending ? <span className="button-spinner"/> : <Icon name="send" size={18}/>}</button></form>
      {error && <div className="chat-error" role="alert">{error}</div>}
    </section>
  </div>;
  return embedded ? <div className="embedded-inbox"><h2>Booked conversations</h2>{content}</div> : <main className="messenger-page">{content}</main>;
}

function AdminReview() {
  const [applications, setApplications] = useState([]); const [error, setError] = useState(''); const [reviewing, setReviewing] = useState(''); const [loading, setLoading] = useState(true);
  const load = async () => { try { setApplications(await apiRequest('/api/admin/counsellor-applications')); } catch (caught) { setError(caught.message); } finally { setLoading(false); } };
  useEffect(() => { load(); }, []);
  const review = async (idValue, decision, level = 'student') => { setReviewing(idValue); setError(''); try { await apiRequest(`/api/admin/counsellor-applications/${idValue}/${decision}`, { method: 'POST', body: JSON.stringify({ level }) }); await load(); } catch (caught) { setError(caught.message); } finally { setReviewing(''); } };
  return <main className="workspace-page"><section className="workspace-card"><div className="section-label">HTU COUNSELLING LEAD</div><h1>Counsellor approvals</h1><p>Verify applicants against HTU records. Approved student counsellors may escalate conversations to a senior counsellor.</p>{error && <div className="form-error" role="alert">{error}</div>}{loading && <div className="workspace-notice" role="status">Loading pending applications…</div>}{!loading && applications.length === 0 && <div className="workspace-empty"><Icon name="check"/><h2>No pending applications</h2><p>New counsellor applications will appear here.</p></div>}<div className="workspace-list">{applications.map(item => <article key={item.id}><div><small>{item.applicationType?.replace('_', ' ')}</small><h2>{item.displayName}</h2><p>{item.email} · HTU ID: {item.schoolId}</p></div><div className="review-actions"><button className="reject" disabled={Boolean(reviewing)} onClick={() => review(item.id, 'reject')}>{reviewing === item.id ? 'Saving…' : 'Reject'}</button><button disabled={Boolean(reviewing)} onClick={() => review(item.id, 'approve', 'student')}>{reviewing === item.id ? 'Saving…' : 'Approve counsellor'}</button><button disabled={Boolean(reviewing)} onClick={() => review(item.id, 'approve', 'senior')}>{reviewing === item.id ? 'Saving…' : 'Approve senior'}</button></div></article>)}</div></section></main>;
}

export default App;
