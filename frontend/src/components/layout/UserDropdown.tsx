import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bookmark, ChevronDown, LogOut, Settings } from 'lucide-react';
import { PublicUser } from '../../api/types';
import { getAvatarVariantUrl } from '../../lib/avatar';
import { LogoutButton } from './LogoutButton';

export const UserDropdown = ({ user }: { user: NonNullable<PublicUser> }) => {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen]);

  return (
    <div className="relative" ref={containerRef}>
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        className="hidden items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] py-1 pl-1 pr-3 text-white/80 transition hover:border-cyan-300/20 hover:text-cyan-200 sm:inline-flex"
      >
        {user.avatar ? (
          <img
            src={
              getAvatarVariantUrl(user.avatar, 'small') ??
              getAvatarVariantUrl(user.avatar, 'preview') ??
              getAvatarVariantUrl(user.avatar, 'original') ??
              undefined
            }
            alt={user.username}
            className="h-7 w-7 rounded-full object-cover"
          />
        ) : (
          <div className="flex h-7 w-7 items-center justify-center rounded-full bg-cyan-400/20 text-[10px] font-bold text-cyan-300">
            {user.username[0].toUpperCase()}
          </div>
        )}
        <span className="font-medium">@{user.username}</span>
        <ChevronDown
          className={`h-3.5 w-3.5 text-white/40 transition duration-200 ${isOpen ? 'rotate-180' : ''}`}
        />
      </button>

      {isOpen ? (
        <div className="absolute right-0 top-full z-50 mt-2 w-56 rounded-xl border border-white/10 bg-[#11161d] p-1.5 shadow-2xl">
          <Link
            to="/account"
            onClick={() => setIsOpen(false)}
            className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm text-white/80 transition hover:bg-white/[0.05] hover:text-cyan-100"
          >
            <Settings className="h-4 w-4 text-white/50" />
            Account settings
          </Link>
          <Link
            to="/saved-posts"
            onClick={() => setIsOpen(false)}
            className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm text-white/80 transition hover:bg-white/[0.05] hover:text-cyan-100"
          >
            <Bookmark className="h-4 w-4 text-white/50" />
            Saved posts
          </Link>

          <div className="my-1.5 h-px w-full bg-white/10" />

          <LogoutButton
            className="w-full justify-start text-red-400 hover:bg-red-400/10 hover:text-red-300"
            variant="ghost"
          >
            <LogOut className="mr-2 h-4 w-4" />
            Sign out
          </LogoutButton>
        </div>
      ) : null}
    </div>
  );
};
