// // src/components/GlobalDBToggle.jsx
// import React, { useState } from 'react';
// import { useGlobalDB } from '../context/GlobalDBContext';

// export default function GlobalDBToggle({ session, onNavigateSettings }) {
//   const { isPersonalMode, hasPersonalKeys, toggleMode } = useGlobalDB();
//   const [showInfo, setShowInfo] = useState(false);

//   if (!session) return null;

//   const handleToggle = (wantPersonal) => {
//     if (wantPersonal && !hasPersonalKeys) {
//       setShowInfo(true);
//       return;
//     }
//     toggleMode(wantPersonal);
//   };

//   return (
//     <div className="gdb-toggle-wrap">
//       <div className="gdb-label-row">
//         <span className="gdb-label">Database Mode</span>
//         {!hasPersonalKeys && (
//           <button
//             className="gdb-info-btn"
//             onClick={() => setShowInfo(s => !s)}
//             title="Why is Personal DB disabled?"
//           >ℹ️</button>
//         )}
//       </div>

//       <div className="gdb-pill-row">
//         <button
//           className={`gdb-pill${!isPersonalMode ? ' active guest' : ''}`}
//           onClick={() => handleToggle(false)}
//         >
//           <span className="gdb-pill-icon">🌍</span>
//           <span>Global DB</span>
//         </button>
//         <button
//           className={`gdb-pill${isPersonalMode ? ' active personal' : ''} ${!hasPersonalKeys ? 'disabled' : ''}`}
//           onClick={() => handleToggle(true)}
//           disabled={!hasPersonalKeys}
//         >
//           <span className="gdb-pill-icon">🔒</span>
//           <span>My DB</span>
//         </button>
//       </div>

//       <div className="gdb-status-row">
//         {isPersonalMode
//           ? <span className="gdb-status personal">✅ Using your personal Pinecone &amp; Cloudinary</span>
//           : <span className="gdb-status guest">🌍 Using shared demo database</span>
//         }
//       </div>

//       {showInfo && (
//         <div className="gdb-info-box">
//           <button className="gdb-info-close" onClick={() => setShowInfo(false)}>✕</button>
//           <p>⚙️ <strong>Set credentials first!</strong></p>
//           <p>Go to <strong>Settings → Configuration</strong> and add your Pinecone API Key and Cloudinary URL to unlock your personal database.</p>
//           {onNavigateSettings && (
//             <button
//               className="gdb-info-cta"
//               onClick={() => { setShowInfo(false); onNavigateSettings(); }}
//             >
//               Go to Settings →
//             </button>
//           )}
//         </div>
//       )}
//     </div>
//   );
// }