import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';

const Leaderboard = ({ topic }) => {
  const navigate = useNavigate();

  // Mock users for the current domain
  const users = [
    { id: 1, name: 'Alex Rivera', level: 14, xp: 12450, rank: 1, topic: topic, roadmap: '80%' },
    { id: 2, name: 'Sarah Chen', level: 12, xp: 10800, rank: 2, topic: topic, roadmap: '65%' },
    { id: 3, name: 'Marcus Bloom', level: 11, xp: 9500, rank: 3, topic: topic, roadmap: '50%' },
    { id: 4, name: 'Elena Vance', level: 9, xp: 7200, rank: 4, topic: topic, roadmap: '40%' },
    { id: 5, name: 'You', level: 8, xp: 6800, rank: 5, topic: topic, roadmap: '35%', isMe: true },
    { id: 6, name: 'David Kim', level: 7, xp: 5400, rank: 6, topic: topic, roadmap: '20%' },
  ];

  return (
    <div className="space-y-xxl pb-20">
      {/* Header */}
      <motion.header 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="space-y-md"
      >
        <div className="inline-block bg-secondary text-on-primary px-4 py-1 hard-shadow text-xs uppercase font-bold tracking-widest">
          {topic} Global Ranking
        </div>
        <h1 className="text-display-lg uppercase italic leading-tight">
          Domain <span className="text-secondary">Leaderboard</span>
        </h1>
      </motion.header>

      {/* Leaderboard Table */}
      <div className="bg-surface border-4 border-on-surface hard-shadow overflow-hidden">
        <div className="grid grid-cols-12 bg-on-surface text-surface p-md font-bold uppercase tracking-widest text-xs">
          <div className="col-span-1 text-center">Rank</div>
          <div className="col-span-5 px-md">User</div>
          <div className="col-span-2 text-center">Level</div>
          <div className="col-span-2 text-center">XP</div>
          <div className="col-span-2 text-center">Progress</div>
        </div>
        <div className="divide-y-4 divide-on-surface">
          {users.map((user, i) => (
            <motion.div
              key={user.id}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: i * 0.05 }}
              onClick={() => navigate(`/profile/${user.id}`)}
              className={`grid grid-cols-12 p-md items-center cursor-pointer transition-colors group ${
                user.isMe ? 'bg-primary/10 hover:bg-primary/20' : 'hover:bg-surface-variant'
              }`}
            >
              <div className="col-span-1 text-center font-display-md italic text-primary">
                #{user.rank}
              </div>
              <div className="col-span-5 px-md flex items-center gap-md">
                <div className={`w-10 h-10 border-2 border-on-surface ${user.isMe ? 'bg-primary' : 'bg-surface-container-high'} flex items-center justify-center font-bold`}>
                  {user.name.charAt(0)}
                </div>
                <span className="font-bold text-on-surface group-hover:text-primary transition-colors">
                  {user.name} {user.isMe && '(You)'}
                </span>
              </div>
              <div className="col-span-2 text-center font-bold">Lvl {user.level}</div>
              <div className="col-span-2 text-center opacity-70 font-mono text-xs">{user.xp} XP</div>
              <div className="col-span-2 text-center px-md">
                <div className="h-4 bg-surface-container border-2 border-on-surface p-px relative">
                  <div className="h-full bg-secondary" style={{ width: user.roadmap }}></div>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default Leaderboard;
