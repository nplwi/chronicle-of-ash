import { useEffect, useState, type FormEvent } from 'react';
import {
  Check,
  Copy,
  Flame,
  Globe,
  KeyRound,
  Lock,
  LockOpen,
  LogOut,
  Plus,
  RefreshCw,
  Shield,
  Trash2,
  Users,
} from 'lucide-react';
import { isFirebaseConfigured } from '../core/firebase/firebaseClient';
import type { ServerMode, ServerRecord } from '../core/types/server';
import {
  getSavedOnlineCharacter,
  MAX_OWNED_SERVERS,
  useServerManager,
} from '../store/useServerManager';
import { OnlineCharacterCreator } from './OnlineCharacterCreator';

interface ServerRowProps {
  record: ServerRecord;
  isOwned: boolean;
  isBusy: boolean;
  savedHeroName: string | null;
  onEnter: (serverId: string) => void;
  onDelete?: (serverId: string) => void;
  onUpdatePassword?: (serverId: string, newPassword: string) => Promise<boolean>;
}

function ServerCard({
  record,
  isOwned,
  isBusy,
  savedHeroName,
  onEnter,
  onDelete,
  onUpdatePassword,
}: ServerRowProps) {
  const [copied, setCopied] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [editingPassword, setEditingPassword] = useState(false);
  const [newPassword, setNewPassword] = useState('');

  const { meta, playerCount = 0 } = record;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(meta.id);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Fallback ignored if clipboard blocked
    }
  };

  const handlePasswordSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!onUpdatePassword) return;
    const ok = await onUpdatePassword(meta.id, newPassword);
    if (ok) {
      setEditingPassword(false);
      setNewPassword('');
    }
  };

  return (
    <div className="parchment-panel border border-[#9E8B6B] p-3.5 text-[#1E1B18] shadow-md">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h4 className="truncate font-display text-base font-bold text-[#221912]">
              {meta.name}
            </h4>
            {meta.mode === 'ironman' ? (
              <span className="inline-flex items-center gap-1 border border-[#8B2635] bg-[#3D141C] px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#F4EFE6]">
                <Flame className="h-2.5 w-2.5 text-[#D96B27]" />
                Ironman
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 border border-[#8D7D5E] bg-[#E8DEC8] px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#4A3B28]">
                <Shield className="h-2.5 w-2.5" />
                Normal
              </span>
            )}
            {meta.hasPassword ? (
              <span className="inline-flex items-center gap-1 border border-[#A67C37] bg-[#F3E7CC] px-1.5 py-0.5 text-[10px] font-semibold uppercase text-[#6D4D18]">
                <Lock className="h-2.5 w-2.5" />
                Locked
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 border border-[#5B7A4C] bg-[#E4EEDF] px-1.5 py-0.5 text-[10px] font-semibold uppercase text-[#2D4A22]">
                <LockOpen className="h-2.5 w-2.5" />
                Open
              </span>
            )}
          </div>

          <div className="mt-1.5 flex flex-wrap items-center gap-3 font-mono text-xs text-[#5B4B36]">
            <span className="inline-flex items-center gap-1.5 rounded border border-[#B8A582] bg-[#EDE3CE] px-2 py-0.5 font-bold text-[#2B1D12]">
              ID: {meta.id}
              <button
                type="button"
                onClick={handleCopy}
                title="Copy Server ID"
                className="text-[#7A5C29] transition-colors hover:text-[#2B1D12]"
              >
                {copied ? (
                  <Check className="h-3.5 w-3.5 text-[#2D6A2E]" />
                ) : (
                  <Copy className="h-3.5 w-3.5" />
                )}
              </button>
            </span>

            <span className="inline-flex items-center gap-1">
              <Users className="h-3.5 w-3.5 text-[#7A5C29]" />
              {playerCount}/{meta.maxPlayers}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            disabled={isBusy}
            onClick={() => onEnter(meta.id)}
            className="brass-bezel bg-[#2B1B12] px-3 py-1.5 font-display text-xs font-bold uppercase tracking-wider text-[#F4EFE6] hover:bg-[#3D271B] disabled:opacity-50"
          >
            {savedHeroName ? `Enter as ${savedHeroName}` : 'Enter World (New Hero)'}
          </button>

          {isOwned && onUpdatePassword && (
            <button
              type="button"
              disabled={isBusy}
              onClick={() => {
                setEditingPassword((v) => !v);
                setConfirmDelete(false);
              }}
              title="Change Password"
              className="inline-flex items-center gap-1 border border-[#9E8B6B] bg-[#EAE2D3] px-2.5 py-1.5 text-xs font-semibold text-[#3B2E1E] hover:bg-[#DFD4BE] disabled:opacity-50"
            >
              <KeyRound className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Change Password</span>
            </button>
          )}

          {isOwned && onDelete && !confirmDelete && (
            <button
              type="button"
              disabled={isBusy}
              onClick={() => {
                setConfirmDelete(true);
                setEditingPassword(false);
              }}
              title="Delete Server"
              className="inline-flex items-center gap-1 border border-[#8B2635]/40 bg-[#F3E4E6] px-2.5 py-1.5 text-xs font-semibold text-[#8B2635] hover:bg-[#EAD1D4] disabled:opacity-50"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Delete</span>
            </button>
          )}
        </div>
      </div>

      {isOwned && editingPassword && (
        <form
          onSubmit={handlePasswordSubmit}
          className="mt-3 flex flex-wrap items-center gap-2 border-t border-[#CBBBA0] pt-2.5"
        >
          <input
            type="password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            placeholder="New password (leave blank to make Open)"
            className="min-w-[200px] flex-1 border border-[#8D7D5E] bg-[#F7F1E5] px-2.5 py-1.5 text-xs text-[#1E1B18] focus:border-[#A67C37] focus:outline-none"
          />
          <button
            type="submit"
            disabled={isBusy}
            className="border border-[#7A5C29] bg-[#C99E4C] px-3 py-1.5 text-xs font-bold text-[#1E160F] hover:bg-[#D6AC5B] disabled:opacity-50"
          >
            Save
          </button>
          <button
            type="button"
            onClick={() => {
              setEditingPassword(false);
              setNewPassword('');
            }}
            className="border border-[#B8AC92] bg-[#EAE2D3] px-2.5 py-1.5 text-xs text-[#3B2E1E] hover:bg-[#DFD4BE]"
          >
            Cancel
          </button>
        </form>
      )}

      {isOwned && confirmDelete && onDelete && (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#8B2635]/30 pt-2.5">
          <span className="text-xs font-semibold text-[#8B2635]">
            Permanently delete &ldquo;{meta.name}&rdquo; ({meta.id})? This frees 1 hosted slot.
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={isBusy}
              onClick={() => {
                onDelete(meta.id);
                setConfirmDelete(false);
              }}
              className="border border-[#6D1A26] bg-[#8B2635] px-3 py-1 text-xs font-bold text-[#F4EFE6] hover:bg-[#A32D3E] disabled:opacity-50"
            >
              Confirm Delete
            </button>
            <button
              type="button"
              onClick={() => setConfirmDelete(false)}
              className="border border-[#B8AC92] bg-[#EAE2D3] px-2.5 py-1 text-xs text-[#3B2E1E] hover:bg-[#DFD4BE]"
            >
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export function OnlineServersModal() {
  const {
    currentUid,
    ownedServers,
    joinedServers,
    activeServer,
    pendingCreationServer,
    connectionStatus,
    isInitializing,
    isBusy,
    error,
    toast,
    clearError,
    clearToast,
    initOnlineSession,
    refreshServers,
    createServer,
    joinServer,
    enterServer,
    completeOnlineCharacterCreation,
    cancelOnlineCharacterCreation,
    leaveActiveServer,
    deleteServer,
    updateServerPassword,
  } = useServerManager();

  const [createName, setCreateName] = useState('');
  const [createPassword, setCreatePassword] = useState('');
  const [createMaxPlayers, setCreateMaxPlayers] = useState(4);
  const [createMode, setCreateMode] = useState<ServerMode>('normal');

  const [joinId, setJoinId] = useState('');
  const [joinPassword, setJoinPassword] = useState('');

  useEffect(() => {
    void initOnlineSession();
  }, [initOnlineSession]);

  const hostedLimitReached = ownedServers.length >= MAX_OWNED_SERVERS;

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();
    if (hostedLimitReached) return;
    const created = await createServer({
      name: createName,
      password: createPassword,
      maxPlayers: createMaxPlayers,
      mode: createMode,
    });
    if (created) {
      setCreateName('');
      setCreatePassword('');
      setCreateMaxPlayers(4);
      setCreateMode('normal');
    }
  };

  const handleJoin = async (e: FormEvent) => {
    e.preventDefault();
    const joined = await joinServer({
      serverId: joinId,
      password: joinPassword,
    });
    if (joined) {
      setJoinId('');
      setJoinPassword('');
    }
  };

  if (!isFirebaseConfigured) {
    return (
      <section
        aria-label="Online Servers Configuration Notice"
        className="mx-auto mt-8 max-w-3xl"
      >
        <div className="parchment-panel border-2 border-[#A67C37] p-6 text-[#1E1B18] shadow-xl">
          <div className="flex items-start gap-3">
            <Globe className="mt-0.5 h-6 w-6 shrink-0 text-[#8B5E1A]" />
            <div>
              <h2 className="font-display text-xl font-bold text-[#221912]">
                Online Realms Not Configured
              </h2>
              <p className="mt-2 font-fell text-sm leading-relaxed text-[#4A3B28]">
                Firebase Realtime Database credentials are not set in this
                environment. Your 3 local Solo Ledgers continue to work
                normally.
              </p>
              <div className="mt-3 border border-[#CBBBA0] bg-[#EFE5D1] p-3 font-mono text-xs text-[#3B2E1E]">
                Add the 7{' '}
                <span className="font-bold">VITE_FIREBASE_*</span> keys from{' '}
                <span className="font-bold">.env.example</span> to{' '}
                <span className="font-bold">.env.local</span> (or Vercel
                Environment Variables) to enable Online Servers.
              </div>
            </div>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section aria-label="Online Multiplayer Servers" className="mt-8 space-y-6">
      {/* Status / Error / Toast Banners */}
      {error && (
        <div
          onClick={clearError}
          role="alert"
          className="cursor-pointer border border-[#8B2635] bg-[#3D141C] px-4 py-2.5 text-sm text-[#F4EFE6]"
        >
          {error}{' '}
          <span className="ml-2 text-xs text-[#C8BFA8]">(click to dismiss)</span>
        </div>
      )}

      {toast && (
        <div
          onClick={clearToast}
          role="status"
          className="cursor-pointer border border-[#A67C37] bg-[#263824] px-4 py-2.5 text-sm text-[#F4EFE6]"
        >
          {toast}{' '}
          <span className="ml-2 text-xs text-[#C8BFA8]">(click to dismiss)</span>
        </div>
      )}

      {/* Active Connected Realm Banner */}
      {activeServer && (
        <div className="brass-bezel border-2 border-[#C99E4C] bg-[#241810] p-4 text-[#F4EFE6] shadow-xl">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-[#C99E4C]">
                <Globe className="h-4 w-4" />
                <span>Connected to Online Realm (Lobby Ready)</span>
              </div>
              <h3 className="mt-1 font-display text-xl font-bold">
                {activeServer.meta.name}{' '}
                <span className="ml-2 font-mono text-sm text-[#C99E4C]">
                  [{activeServer.meta.id}]
                </span>
              </h3>
              <p className="mt-1 font-mono text-xs text-[#C8BFA8]">
                Mode: {activeServer.meta.mode.toUpperCase()} &middot; Players:{' '}
                {activeServer.playerCount ?? 1}/{activeServer.meta.maxPlayers}{' '}
                &middot; World Day {activeServer.worldState?.day ?? 1}
              </p>
            </div>
            <button
              type="button"
              onClick={() => void leaveActiveServer()}
              className="inline-flex items-center gap-1.5 border border-[#8B2635] bg-[#3D141C] px-3.5 py-2 font-display text-xs font-bold uppercase tracking-wider text-[#F4EFE6] hover:bg-[#571D28]"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Leave Server</span>
            </button>
          </div>
        </div>
      )}

      {/* Identity & Refresh Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 border border-[#5B4732] bg-[#241912]/90 px-4 py-2 text-xs text-[#C8BFA8]">
        <div className="flex flex-wrap items-center gap-3 font-mono">
          <span className="inline-flex items-center gap-1.5">
            <span
              className={`h-2 w-2 rounded-full ${
                connectionStatus === 'connected'
                  ? 'bg-[#63C76A]'
                  : connectionStatus === 'connecting'
                    ? 'animate-pulse bg-[#F7D046]'
                    : connectionStatus === 'permission_denied'
                      ? 'bg-[#E5484D]'
                      : 'bg-[#9E8F74]'
              }`}
            />
            <span className="text-[11px] font-semibold text-[#EAE2D3]">
              {connectionStatus === 'connected'
                ? 'Connected'
                : connectionStatus === 'connecting'
                  ? 'Connecting...'
                  : connectionStatus === 'permission_denied'
                    ? 'Permission Denied'
                    : connectionStatus === 'missing_env'
                      ? 'Missing .env'
                      : 'Offline'}
            </span>
          </span>
          {isInitializing ? (
            <span>Signing in anonymously to Firebase...</span>
          ) : (
            <span>
              Warden UID:{' '}
              <strong className="text-[#E6D5B8]">
                {currentUid ? `${currentUid.slice(0, 10)}...` : 'Offline'}
              </strong>
            </span>
          )}
        </div>
        <button
          type="button"
          disabled={isInitializing || isBusy}
          onClick={() => void refreshServers()}
          className="inline-flex items-center gap-1.5 border border-[#7A5C29] bg-[#2E1F15] px-2.5 py-1 text-xs font-semibold text-[#E6D5B8] hover:bg-[#3D2A1D] disabled:opacity-50"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${isInitializing ? 'animate-spin' : ''}`} />
          <span>Refresh</span>
        </button>
      </div>

      {/* Create & Join Forms */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Create Server */}
        <form
          onSubmit={handleCreate}
          className="parchment-panel border-2 border-[#8D7D5E] p-5 text-[#1E1B18] shadow-lg"
        >
          <div className="flex items-center justify-between border-b border-[#CBBBA0] pb-2.5">
            <h3 className="flex items-center gap-2 font-display text-lg font-bold text-[#221912]">
              <Plus className="h-4 w-4 text-[#8B5E1A]" />
              <span>Create Server</span>
            </h3>
            <span className="font-mono text-xs font-bold text-[#6D4D18]">
              {ownedServers.length}/{MAX_OWNED_SERVERS} Hosted
            </span>
          </div>

          <div className="mt-4 space-y-3">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[#4A3B28]">
                Server Name
              </label>
              <input
                type="text"
                maxLength={36}
                required
                disabled={hostedLimitReached || isBusy}
                value={createName}
                onChange={(e) => setCreateName(e.target.value)}
                placeholder="e.g. Ashford Fellowship"
                className="mt-1 w-full border border-[#8D7D5E] bg-[#F7F1E5] px-3 py-2 text-sm text-[#1E1B18] focus:border-[#A67C37] focus:outline-none disabled:opacity-50"
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="sm:col-span-1">
                <label className="block text-xs font-bold uppercase tracking-wider text-[#4A3B28]">
                  Max Players (2–8)
                </label>
                <input
                  type="number"
                  min={2}
                  max={8}
                  disabled={hostedLimitReached || isBusy}
                  value={createMaxPlayers}
                  onChange={(e) =>
                    setCreateMaxPlayers(
                      Math.max(2, Math.min(8, Number(e.target.value) || 2))
                    )
                  }
                  className="mt-1 w-full border border-[#8D7D5E] bg-[#F7F1E5] px-3 py-2 font-mono text-sm text-[#1E1B18] focus:border-[#A67C37] focus:outline-none disabled:opacity-50"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-bold uppercase tracking-wider text-[#4A3B28]">
                  Password (Optional)
                </label>
                <input
                  type="password"
                  disabled={hostedLimitReached || isBusy}
                  value={createPassword}
                  onChange={(e) => setCreatePassword(e.target.value)}
                  placeholder="Leave blank for open realm"
                  className="mt-1 w-full border border-[#8D7D5E] bg-[#F7F1E5] px-3 py-2 text-sm text-[#1E1B18] focus:border-[#A67C37] focus:outline-none disabled:opacity-50"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[#4A3B28]">
                Realm Mode
              </label>
              <div className="mt-1 grid grid-cols-2 gap-2">
                <button
                  type="button"
                  disabled={hostedLimitReached || isBusy}
                  onClick={() => setCreateMode('normal')}
                  className={`flex items-center justify-center gap-1.5 border px-3 py-2 text-xs font-bold uppercase ${
                    createMode === 'normal'
                      ? 'border-[#7A5C29] bg-[#C99E4C] text-[#1E160F]'
                      : 'border-[#B8A582] bg-[#EDE3CE] text-[#4A3B28]'
                  }`}
                >
                  <Shield className="h-3.5 w-3.5" />
                  Normal
                </button>
                <button
                  type="button"
                  disabled={hostedLimitReached || isBusy}
                  onClick={() => setCreateMode('ironman')}
                  className={`flex items-center justify-center gap-1.5 border px-3 py-2 text-xs font-bold uppercase ${
                    createMode === 'ironman'
                      ? 'border-[#8B2635] bg-[#8B2635] text-[#F4EFE6]'
                      : 'border-[#B8A582] bg-[#EDE3CE] text-[#4A3B28]'
                  }`}
                >
                  <Flame className="h-3.5 w-3.5" />
                  Ironman
                </button>
              </div>
            </div>

            {hostedLimitReached && (
              <p className="border border-[#8B2635]/40 bg-[#F3E4E6] px-3 py-2 text-xs font-semibold text-[#8B2635]">
                Maximum of {MAX_OWNED_SERVERS}/{MAX_OWNED_SERVERS} hosted servers reached. Delete one below to create a new server.
              </p>
            )}

            <button
              type="submit"
              disabled={hostedLimitReached || isBusy || isInitializing}
              className="brass-bezel w-full bg-[#2B1B12] px-4 py-2.5 font-display text-xs font-bold uppercase tracking-widest text-[#F4EFE6] hover:bg-[#3B261B] disabled:cursor-not-allowed disabled:opacity-50"
            >
              + Create Server
            </button>
          </div>
        </form>

        {/* Join Server */}
        <form
          onSubmit={handleJoin}
          className="parchment-panel border-2 border-[#8D7D5E] p-5 text-[#1E1B18] shadow-lg"
        >
          <div className="flex items-center justify-between border-b border-[#CBBBA0] pb-2.5">
            <h3 className="flex items-center gap-2 font-display text-lg font-bold text-[#221912]">
              <Globe className="h-4 w-4 text-[#8B5E1A]" />
              <span>Join Server</span>
            </h3>
            <span className="font-mono text-xs text-[#6D4D18]">Via Server ID</span>
          </div>

          <div className="mt-4 space-y-3">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[#4A3B28]">
                Server ID
              </label>
              <input
                type="text"
                required
                disabled={isBusy}
                value={joinId}
                onChange={(e) => setJoinId(e.target.value.toUpperCase())}
                placeholder="e.g. ASHK-4821"
                className="mt-1 w-full border border-[#8D7D5E] bg-[#F7F1E5] px-3 py-2 font-mono text-sm uppercase text-[#1E1B18] focus:border-[#A67C37] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[#4A3B28]">
                Server Password (if locked)
              </label>
              <input
                type="password"
                disabled={isBusy}
                value={joinPassword}
                onChange={(e) => setJoinPassword(e.target.value)}
                placeholder="Leave blank if server is open"
                className="mt-1 w-full border border-[#8D7D5E] bg-[#F7F1E5] px-3 py-2 text-sm text-[#1E1B18] focus:border-[#A67C37] focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={isBusy || isInitializing}
              className="brass-bezel mt-2 w-full bg-[#3A5A40] px-4 py-2.5 font-display text-xs font-bold uppercase tracking-widest text-[#F4EFE6] hover:bg-[#497050] disabled:cursor-not-allowed disabled:opacity-50"
            >
              Join Server
            </button>
          </div>
        </form>
      </div>

      {/* My Hosted Servers */}
      <div className="space-y-3">
        <h3 className="font-display text-lg font-bold tracking-wide text-[#F4EFE6]">
          My Hosted Servers ({ownedServers.length}/{MAX_OWNED_SERVERS})
        </h3>
        {ownedServers.length === 0 ? (
          <div className="border border-dashed border-[#6D5A40] bg-[#241912]/60 p-5 text-center font-fell text-sm italic text-[#C8BFA8]">
            You have not created any online realms yet. Use the form above to
            host up to {MAX_OWNED_SERVERS} persistent servers.
          </div>
        ) : (
          <div className="space-y-3">
            {ownedServers.map((rec) => (
              <ServerCard
                key={rec.meta.id}
                record={rec}
                isOwned
                isBusy={isBusy}
                savedHeroName={
                  currentUid
                    ? (getSavedOnlineCharacter(rec.meta.id, currentUid)?.character
                        .name ?? null)
                    : null
                }
                onEnter={(id) => void enterServer(id)}
                onDelete={(id) => void deleteServer(id)}
                onUpdatePassword={updateServerPassword}
              />
            ))}
          </div>
        )}
      </div>

      {/* Joined Servers */}
      <div className="space-y-3">
        <h3 className="font-display text-lg font-bold tracking-wide text-[#F4EFE6]">
          Joined Servers ({joinedServers.length})
        </h3>
        {joinedServers.length === 0 ? (
          <div className="border border-dashed border-[#6D5A40] bg-[#241912]/60 p-5 text-center font-fell text-sm italic text-[#C8BFA8]">
            No joined servers yet. Enter a friend&apos;s Server ID above to join
            their realm.
          </div>
        ) : (
          <div className="space-y-3">
            {joinedServers.map((rec) => (
              <ServerCard
                key={rec.meta.id}
                record={rec}
                isOwned={false}
                isBusy={isBusy}
                savedHeroName={
                  currentUid
                    ? (getSavedOnlineCharacter(rec.meta.id, currentUid)?.character
                        .name ?? null)
                    : null
                }
                onEnter={(id) => void enterServer(id)}
              />
            ))}
          </div>
        )}
      </div>

      {pendingCreationServer && (
        <OnlineCharacterCreator
          server={pendingCreationServer}
          isBusy={isBusy}
          onConfirm={async (input) => {
            await completeOnlineCharacterCreation(
              pendingCreationServer.meta.id,
              input
            );
          }}
          onCancel={cancelOnlineCharacterCreation}
        />
      )}
    </section>
  );
}
