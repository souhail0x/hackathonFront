import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '../context/AuthContext';
import { communityApi, authApi, roadmapApi } from '../services/api';
import tutorIcon from '../assets/tutor_icon.png';

/* ──────────────────────────────────────────
   Helpers
   ────────────────────────────────────────── */
const formatDate = (iso) => {
  if (!iso) return '';
  return new Date(iso).toLocaleDateString('fr-FR', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit'
  });
};

const getRoleBadge = (id) => {
  const roles = ['Pionnier 🚀', 'Codeur Fou ⚡', 'Maître IA 🧠', 'Architecte 💎', 'Curieux 🎯'];
  return roles[id % roles.length];
};

const getAvatarColor = (id) => {
  const colors = [
    'bg-[#0ea5e9] text-white',
    'bg-[#ec4899] text-white',
    'bg-[#10b981] text-on-surface',
    'bg-[#f59e0b] text-on-surface',
    'bg-[#8b5cf6] text-white'
  ];
  return colors[id % colors.length];
};

const Community = () => {
  const { user } = useAuth();
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [commentingId, setCommentingId] = useState(null);
  
  // Form State
  const [newTitle, setNewTitle] = useState('');
  const [newContent, setNewContent] = useState('');
  const [commentInputs, setCommentInputs] = useState({}); // postId -> comment string

  // Search & Filter State
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState('all'); // all, mine, popular
  const [expandedComments, setExpandedComments] = useState({}); // postId -> boolean
  const [userXp, setUserXp] = useState(0);

  // Helper pour identifier le User de la même façon que sur le reste de l'app
  const getNumericUserId = () => {
    try {
      const token = localStorage.getItem('auth_token');
      if (token) {
        const payload = JSON.parse(atob(token.split('.')[1]));
        const realId = payload.userId || payload.id || (!isNaN(parseInt(payload.sub)) ? parseInt(payload.sub) : null);
        if (realId) return realId;
      }
    } catch (e) {}

    if (user) {
      const uniqueKey = user.uid || user.email;
      if (uniqueKey) {
        let hash = 0;
        for (let i = 0; i < uniqueKey.length; i++) {
          const char = uniqueKey.charCodeAt(i);
          hash = (hash << 5) - hash + char;
          hash = hash & hash;
        }
        return Math.abs(hash) || 1;
      }
    }
    return 1;
  };

  const currentUserId = getNumericUserId();

  const fetchPostsAndXp = async () => {
    try {
      setLoading(true);

      // Fetch posts
      const postsRes = await communityApi.getAll(currentUserId);
      setPosts(postsRes.data || []);

      // Fetch user XP from leaderboard to display in header stats
      const lbRes = await authApi.getLeaderboard();
      if (lbRes.data) {
        const me = lbRes.data.find(s => s.id === currentUserId);
        if (me) {
          setUserXp(me.xp);
        }
      }
    } catch (err) {
      console.error('Failed to fetch community data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user) {
      fetchPostsAndXp();
    }
  }, [user]);

  // Daily publication limit check
  const getTodayPostsCount = () => {
    const today = new Date().toDateString();
    return posts.filter(p => {
      if (!p.etudiantId || p.etudiantId !== currentUserId) return false;
      return new Date(p.dateCreation).toDateString() === today;
    }).length;
  };

  const todayPostsCount = getTodayPostsCount();
  const limitReached = todayPostsCount >= 3;

  // Actions
  const handleCreatePost = async (e) => {
    e.preventDefault();
    if (!newTitle.trim() || !newContent.trim()) return;
    if (limitReached) {
      alert("Tu as atteint la limite de 3 publications aujourd'hui !");
      return;
    }

    try {
      setSubmitting(true);
      const res = await communityApi.createPost({
        titre: newTitle,
        contenu: newContent,
        etudiantId: currentUserId
      });
      
      // Update state
      setPosts(prev => [res.data, ...prev]);
      setNewTitle('');
      setNewContent('');
      
      // Refresh XP
      fetchPostsAndXp();
    } catch (err) {
      const errMsg = err.response?.data?.error || "Une erreur s'est produite lors de la publication.";
      alert(errMsg);
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleLike = async (postId) => {
    try {
      const res = await communityApi.toggleLike(postId, currentUserId);
      setPosts(prev => prev.map(p => p.id === postId ? res.data : p));
      
      // Refresh user stats (since liking adds/removes XP to the publisher)
      const lbRes = await authApi.getLeaderboard();
      if (lbRes.data) {
        const me = lbRes.data.find(s => s.id === currentUserId);
        if (me) setUserXp(me.xp);
      }
    } catch (err) {
      console.error('Failed to toggle like:', err);
    }
  };

  const handleAddComment = async (postId) => {
    const text = commentInputs[postId];
    if (!text || !text.trim()) return;

    try {
      setCommentingId(postId);
      const res = await communityApi.addComment(postId, {
        contenu: text,
        etudiantId: currentUserId
      });
      
      // Update posts state with new post structure (which has comment list)
      setPosts(prev => prev.map(p => p.id === postId ? res.data : p));
      setCommentInputs(prev => ({ ...prev, [postId]: '' }));
      
      // Refresh XP (since commenting awards 10 XP immediately)
      fetchPostsAndXp();
    } catch (err) {
      console.error('Failed to add reply:', err);
    } finally {
      setCommentingId(null);
    }
  };

  const toggleCommentsDrawer = (postId) => {
    setExpandedComments(prev => ({
      ...prev,
      [postId]: !prev[postId]
    }));
  };

  // Filters logic
  const filteredPosts = posts
    .filter(post => {
      // Tab filter
      if (activeTab === 'mine') return post.etudiantId === currentUserId;
      return true;
    })
    .filter(post => {
      // Search filter
      const q = searchQuery.toLowerCase();
      return (
        post.titre.toLowerCase().includes(q) ||
        post.contenu.toLowerCase().includes(q) ||
        `${post.etudiantPrenom} ${post.etudiantNom}`.toLowerCase().includes(q)
      );
    })
    .sort((a, b) => {
      if (activeTab === 'popular') {
        return b.likesCount - a.likesCount;
      }
      // default: creation date descending
      return new Date(b.dateCreation) - new Date(a.dateCreation);
    });

  if (loading && posts.length === 0) {
    return (
      <div className="h-[60vh] flex flex-col items-center justify-center space-y-xl">
        <motion.div
          animate={{ y: [-12, 12, -12], rotate: [-3, 3, -3] }}
          transition={{ repeat: Infinity, duration: 2.5, ease: "easeInOut" }}
          className="relative flex flex-col items-center justify-center"
        >
          <div className="absolute w-24 h-6 bg-on-surface/20 blur-lg rounded-[100%] top-28 animate-pulse"></div>
          <div className="w-28 h-28 filter drop-shadow-[0_0_20px_var(--primary)] relative">
            <img src={tutorIcon} alt="Mascotte" className="w-full h-full object-contain mix-blend-multiply scale-110" />
          </div>
        </motion.div>
        <p className="font-mono text-sm uppercase tracking-[0.2em] text-on-surface-variant animate-pulse font-black text-center pt-6">
          Chargement de l'espace communautaire...
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-xxl pb-20 select-text selection:bg-primary/30 text-on-surface max-w-6xl mx-auto">
      
      {/* ── Header ── */}
      <motion.header 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="space-y-md"
      >
        <div className="inline-block bg-primary text-on-primary px-4 py-1 border-2 border-on-surface hard-shadow text-xs uppercase font-bold tracking-widest">
          Espace Communautaire
        </div>
        <h1 className="text-display-lg uppercase italic leading-tight font-black">
          La <span className="text-primary">Communauté</span>
        </h1>
        <p className="font-body-lg text-on-surface-variant max-w-2xl">
          Échange avec les autres étudiants, pose tes questions, partage tes bons plans et gagne de l'XP en participant activement au collectif.
        </p>
      </motion.header>

      {/* ── XP Stats & Limit Meter ── */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-xl">
        {/* XP Card */}
        <div className="bg-surface-variant border-4 border-on-surface p-xl hard-shadow flex items-center gap-6">
          <div className="w-16 h-16 bg-amber-400 border-4 border-on-surface flex items-center justify-center text-3xl hard-shadow">
            🔥
          </div>
          <div>
            <p className="font-label-sm uppercase tracking-widest text-[10px] text-on-surface-variant font-bold">Ton score communautaire</p>
            <p className="text-3xl font-black italic">{userXp} XP</p>
          </div>
        </div>

        {/* Daily limit check */}
        <div className="bg-surface-variant border-4 border-on-surface p-xl hard-shadow flex flex-col justify-center space-y-xs md:col-span-2">
          <div className="flex justify-between items-center">
            <span className="font-black uppercase tracking-wider text-xs">Limiteur journalier de publications</span>
            <span className="font-mono text-sm font-black bg-on-surface text-surface px-2 py-0.5">{todayPostsCount} / 3 posts</span>
          </div>
          <div className="w-full bg-surface border-2 border-on-surface h-5 relative overflow-hidden">
            <div 
              className={`h-full border-r-2 border-on-surface transition-all duration-500 ${
                todayPostsCount === 3 ? 'bg-red-500' : todayPostsCount === 2 ? 'bg-amber-400' : 'bg-primary'
              }`}
              style={{ width: `${(todayPostsCount / 3) * 100}%` }}
            ></div>
          </div>
          <p className="text-[10px] text-on-surface-variant font-mono uppercase">
            {limitReached 
              ? '🚫 Tu as atteint ta limite de 3 publications pour aujourd\'hui. Reviens demain !' 
              : `⚡ Il te reste ${3 - todayPostsCount} publications possibles pour aujourd'hui.`
            }
          </p>
        </div>
      </div>

      {/* ── Gamification Explainer Panel ── */}
      <div className="bg-surface border-4 border-on-surface p-xl hard-shadow relative overflow-hidden">
        <div className="absolute right-4 top-[-20px] text-[120px] font-black text-on-surface/5 select-none font-mono">
          XP
        </div>
        <h3 className="font-black uppercase text-sm tracking-widest text-secondary mb-sm flex items-center gap-2">
          <span className="material-symbols-outlined">military_tech</span> Guide de gains d'XP
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-md font-mono text-xs">
          <div className="p-sm bg-surface-variant border-2 border-on-surface">
            <span className="font-black text-primary block mb-1">✦ PUBLICATION (+10 XP)</span>
            Gagne 10 XP immédiatement lors de la création d'un nouveau post.
          </div>
          <div className="p-sm bg-surface-variant border-2 border-on-surface">
            <span className="font-black text-secondary block mb-1">✦ FLAMME REÇUE (+10 XP)</span>
            Reçois 10 XP pour chaque like qu'un autre étudiant pose sur ton post.
          </div>
          <div className="p-sm bg-surface-variant border-2 border-on-surface">
            <span className="font-black text-tertiary block mb-1">✦ RÉPONSE (+10 XP)</span>
            Aide tes camarades en répondant à leurs posts pour empocher 10 XP.
          </div>
        </div>
      </div>

      {/* ── Main Layout: Create on Left (or top) & Posts on Right ── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-xl items-start">
        
        {/* LEFT COLUMN: Post creator */}
        <div className="space-y-xl lg:sticky lg:top-20">
          <div className="bg-surface-variant border-4 border-on-surface p-xl hard-shadow space-y-md">
            <h2 className="text-title-lg uppercase italic font-black flex items-center gap-3">
              <span className="w-6 h-1.5 bg-primary"></span>
              Publier un Post
            </h2>

            {limitReached ? (
              <div className="bg-red-500/10 border-2 border-red-500 text-red-500 p-md font-mono text-xs uppercase">
                ⚠️ Limite atteinte ! Tu ne peux plus publier aujourd'hui. Participe plutôt en répondant aux autres pour gagner des points !
              </div>
            ) : (
              <form onSubmit={handleCreatePost} className="space-y-md">
                <div className="space-y-xs">
                  <label className="font-label-sm uppercase tracking-wider text-xs block font-bold" htmlFor="title">Titre de l'annonce</label>
                  <input 
                    required
                    id="title"
                    type="text" 
                    value={newTitle}
                    onChange={(e) => setNewTitle(e.target.value)}
                    placeholder="ex: Question sur le cours React" 
                    className="w-full bg-surface border-2 border-on-surface px-md py-sm outline-none font-bold placeholder:text-on-surface/40 focus:translate-x-1 focus:translate-y-1 focus:shadow-none transition-all"
                  />
                </div>

                <div className="space-y-xs">
                  <label className="font-label-sm uppercase tracking-wider text-xs block font-bold" htmlFor="content">Contenu textuel</label>
                  <textarea 
                    required
                    id="content"
                    rows={4}
                    value={newContent}
                    onChange={(e) => setNewContent(e.target.value)}
                    placeholder="Rédige ton post ici..." 
                    className="w-full bg-surface border-2 border-on-surface px-md py-sm outline-none font-body-md placeholder:text-on-surface/40 focus:translate-x-1 focus:translate-y-1 focus:shadow-none transition-all resize-none"
                  ></textarea>
                </div>

                <button
                  type="submit"
                  disabled={submitting || limitReached}
                  className="w-full bg-primary text-on-primary border-4 border-on-surface py-3 font-black uppercase tracking-wider hard-shadow hover:translate-x-0.5 hover:translate-y-0.5 hover:shadow-none disabled:opacity-50 transition-all text-center block text-sm"
                >
                  {submitting ? 'Publication...' : 'Publier (+10 XP) 🚀'}
                </button>
              </form>
            )}
          </div>
        </div>

        {/* RIGHT COLUMN: Search + Tab Filter + Posts List */}
        <div className="lg:col-span-2 space-y-xl">
          
          {/* Search bar & tab switches */}
          <div className="bg-surface-variant border-4 border-on-surface p-md hard-shadow space-y-md">
            {/* Search Input */}
            <div className="flex items-center bg-surface px-sm py-2 border-2 border-on-surface focus-within:translate-y-0.5 focus-within:translate-x-0.5 focus-within:shadow-none transition-all">
              <span className="material-symbols-outlined text-on-surface font-black mr-2">search</span>
              <input 
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="bg-transparent border-none focus:ring-0 outline-none text-on-surface font-bold uppercase text-xs w-full placeholder:text-on-surface/40" 
                placeholder="Filtrer les annonces ou auteurs..." 
                type="text"
              />
              {searchQuery && (
                <button onClick={() => setSearchQuery('')} className="material-symbols-outlined text-on-surface font-black">close</button>
              )}
            </div>

            {/* Quick Filter tabs */}
            <div className="flex gap-2 flex-wrap">
              {[
                { id: 'all', label: 'Tous les posts', icon: 'forum' },
                { id: 'mine', label: 'Mes publications', icon: 'person' },
                { id: 'popular', label: 'Plus aimés', icon: 'local_fire_department' },
              ].map(tab => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center gap-2 px-4 py-2 border-2 border-on-surface font-black uppercase tracking-wider text-xs transition-all ${
                    activeTab === tab.id
                      ? 'bg-secondary text-on-primary -translate-y-0.5 -translate-x-0.5'
                      : 'bg-surface text-on-surface hover:bg-surface-container-high'
                  }`}
                >
                  <span className="material-symbols-outlined text-sm">{tab.icon}</span>
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {/* Posts List */}
          <div className="space-y-lg">
            {filteredPosts.length === 0 ? (
              <div className="bg-surface border-4 border-dashed border-on-surface py-20 flex flex-col items-center justify-center space-y-4">
                <span className="material-symbols-outlined text-6xl text-on-surface-variant">inbox</span>
                <p className="font-black uppercase tracking-widest text-lg text-on-surface-variant">Aucune publication trouvée</p>
                <p className="text-on-surface-variant italic text-xs">Sois le premier à poser une question communautaire !</p>
              </div>
            ) : (
              filteredPosts.map(post => {
                const isExpanded = !!expandedComments[post.id];
                const isMyPost = post.etudiantId === currentUserId;
                const displayPrenom = isMyPost && user?.displayName ? user.displayName.split(' ')[0] : post.etudiantPrenom;
                const displayNom = isMyPost && user?.displayName ? user.displayName.substring(user.displayName.indexOf(' ') + 1) : post.etudiantNom;
                const authorInitial = displayPrenom ? displayPrenom.charAt(0).toUpperCase() : 'U';
                const postAuthorId = post.etudiantId || 0;
                
                return (
                  <motion.article
                    key={post.id}
                    layout="position"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="bg-surface border-4 border-on-surface p-xl hard-shadow space-y-md relative"
                  >
                    {/* Post Author info */}
                    <div className="flex items-center justify-between pb-sm border-b-2 border-on-surface/10">
                      <div className="flex items-center gap-3">
                        <div className={`w-10 h-10 border-2 border-on-surface flex items-center justify-center font-black text-sm hard-shadow ${getAvatarColor(postAuthorId)}`}>
                          {authorInitial}
                        </div>
                        <div>
                          <p className="font-black uppercase text-xs leading-none">
                            {displayPrenom} {displayNom}
                          </p>
                          <span className="text-[9px] uppercase font-bold tracking-wider text-secondary">
                            {getRoleBadge(postAuthorId)}
                          </span>
                        </div>
                      </div>
                      <span className="text-[10px] font-mono text-on-surface-variant font-bold">
                        {formatDate(post.dateCreation)}
                      </span>
                    </div>

                    {/* Post Content */}
                    <div className="space-y-sm">
                      <h3 className="font-display-lg text-headline-sm uppercase italic font-black">
                        {post.titre}
                      </h3>
                      <p className="font-body-md text-on-surface whitespace-pre-wrap leading-relaxed">
                        {post.contenu}
                      </p>
                    </div>

                    {/* Post Footer / Actions */}
                    <div className="flex gap-4 pt-md border-t border-on-surface/10 items-center justify-between">
                      <div className="flex gap-2">
                        {/* Like button (flame) */}
                        <button
                          onClick={() => handleToggleLike(post.id)}
                          className={`flex items-center gap-1 px-3 py-1.5 border-2 border-on-surface text-xs font-black uppercase tracking-wider transition-all ${
                            post.likedByMe
                              ? 'bg-amber-400 text-on-surface -translate-y-0.5 -translate-x-0.5'
                              : 'bg-surface text-on-surface hover:bg-surface-container-high'
                          }`}
                        >
                          <span className="material-symbols-outlined text-sm font-black">local_fire_department</span>
                          <span>{post.likesCount} Like{post.likesCount !== 1 ? 's' : ''}</span>
                        </button>

                        {/* Expand comments button */}
                        <button
                          onClick={() => toggleCommentsDrawer(post.id)}
                          className={`flex items-center gap-1 px-3 py-1.5 border-2 border-on-surface text-xs font-black uppercase tracking-wider transition-all ${
                            isExpanded ? 'bg-secondary text-on-primary' : 'bg-surface hover:bg-surface-container-high'
                          }`}
                        >
                          <span className="material-symbols-outlined text-sm">chat_bubble</span>
                          <span>{post.comments?.length || 0} Réponses</span>
                        </button>
                      </div>

                      {/* Small badge to show owner of the post */}
                      {post.etudiantId === currentUserId && (
                        <span className="bg-primary text-on-primary px-2 py-0.5 border-2 border-on-surface text-[9px] uppercase font-mono font-black">
                          Mon Post
                        </span>
                      )}
                    </div>

                    {/* Expandable Comments/Replies list */}
                    <AnimatePresence>
                      {isExpanded && (
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: 'auto', opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{ duration: 0.2 }}
                          className="overflow-hidden border-t-2 border-on-surface pt-md mt-md space-y-md"
                        >
                          {/* Comments List */}
                          <div className="space-y-sm max-h-[300px] overflow-y-auto pr-xs custom-scrollbar">
                            {(post.comments || []).length === 0 ? (
                              <p className="text-xs text-on-surface-variant italic font-mono uppercase p-sm text-center">Aucune réponse pour le moment. Lance la discussion !</p>
                            ) : (
                              (post.comments || []).map(comment => {
                                const isMyComment = comment.etudiantId === currentUserId;
                                const displayCommentPrenom = isMyComment && user?.displayName ? user.displayName.split(' ')[0] : comment.etudiantPrenom;
                                const displayCommentNom = isMyComment && user?.displayName ? user.displayName.substring(user.displayName.indexOf(' ') + 1) : comment.etudiantNom;
                                const commentAuthorInitial = displayCommentPrenom ? displayCommentPrenom.charAt(0).toUpperCase() : 'U';
                                const cAuthorId = comment.etudiantId || 0;
                                
                                return (
                                  <div key={comment.id} className="bg-surface-variant border-2 border-on-surface p-sm flex items-start gap-3">
                                    <div className={`w-8 h-8 border-2 border-on-surface flex items-center justify-center font-black text-xs ${getAvatarColor(cAuthorId)}`}>
                                      {commentAuthorInitial}
                                    </div>
                                    <div className="flex-1 min-w-0">
                                      <div className="flex justify-between items-center mb-1">
                                        <span className="font-black uppercase text-[10px] block truncate">
                                          {displayCommentPrenom} {displayCommentNom}
                                        </span>
                                        <span className="text-[8px] font-mono text-on-surface-variant">
                                          {formatDate(comment.dateCreation)}
                                        </span>
                                      </div>
                                      <p className="text-xs font-body-md text-on-surface whitespace-pre-wrap leading-relaxed">
                                        {comment.contenu}
                                      </p>
                                    </div>
                                  </div>
                                );
                              })
                            )}
                          </div>

                          {/* Add comment Form */}
                          <div className="flex gap-2">
                            <input 
                              type="text"
                              value={commentInputs[post.id] || ''}
                              onChange={(e) => setCommentInputs(prev => ({ ...prev, [post.id]: e.target.value }))}
                              placeholder="Écris ta réponse communautaire..."
                              className="flex-1 bg-surface border-2 border-on-surface px-sm py-1.5 text-xs outline-none font-bold"
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') handleAddComment(post.id);
                              }}
                            />
                            <button
                              onClick={() => handleAddComment(post.id)}
                              disabled={commentingId === post.id || !(commentInputs[post.id] || '').trim()}
                              className="bg-tertiary text-on-tertiary border-2 border-on-surface px-4 py-1 text-xs font-black uppercase tracking-wider hard-shadow hover:translate-x-0.5 hover:translate-y-0.5 hover:shadow-none disabled:opacity-50 transition-all"
                            >
                              Répondre (+10 XP)
                            </button>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </motion.article>
                );
              })
            )}
          </div>
        </div>

      </div>

    </div>
  );
};

export default Community;
