// src/features/explorer/FileExplorer.jsx
import React from 'react';
import { useExplorer } from './hooks/useExplorer';
import LockedStates from './components/LockedStates';
import { DeleteImageModal, DeleteFolderModal } from './components/ExplorerModals';
import ExplorerSidebar from './components/ExplorerSidebar';
import ExplorerMain from './components/ExplorerMain';

// 👇 Your absolutely untouched CSS file
import './FileExplorer.css';

export default function FileExplorer({ session, API_BASE_URL, pineconeKey, cloudinarySecret, setSelectedImageUrl }) {
  const { state, actions } = useExplorer({ session, API_BASE_URL, pineconeKey, cloudinarySecret });

  if (!session || !state.hasKeys) {
    return <LockedStates session={session} hasKeys={state.hasKeys} />;
  }

  return (
    <>
      {/* Modals live OUTSIDE the page-fade div so position:fixed is never trapped
          by the animation's transform stacking context */}
      <DeleteImageModal
        target={state.deleteImgTarget}
        isDeleting={state.isDeletingImg}
        onConfirm={actions.confirmDeleteImage}
        onCancel={() => actions.setDeleteImgTarget(null)}
      />

      <DeleteFolderModal
        target={state.deleteFolderTarget}
        count={state.folderImageCount}
        isDeleting={state.isDeletingFolder}
        onConfirm={actions.confirmDeleteFolder}
        onCancel={() => actions.setDeleteFolderTarget(null)}
      />

      <div className="explorer-page page-fade">
      {state.toast && <div className={`explorer-toast ${state.toast.type}`}>{state.toast.msg}</div>}

      <div className="explorer-layout">
        <ExplorerSidebar 
          folders={state.folders} 
          selectedFolder={state.selectedFolder} 
          loadingFolders={state.loadingFolders} 
          onSelect={actions.handleSelectFolder} 
          onDeleteRequest={actions.requestDeleteFolder} 
        />
        <main className="explorer-main">
          <ExplorerMain state={state} actions={actions} setSelectedImageUrl={setSelectedImageUrl} />
        </main>
      </div>
      </div>
    </>
  );
}