import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from './use-auth';

export function useProfile() {
  const { session } = useAuth();
  const [displayName, setDisplayName] = useState('');
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);

  const fetchProfile = useCallback(async () => {
    if (!session?.user) return;
    const { data } = await supabase
      .from('profiles')
      .select('display_name, avatar_url')
      .eq('user_id', session.user.id)
      .single();
    if (data) {
      setDisplayName(data.display_name ?? '');
      setAvatarUrl(data.avatar_url ?? null);
    }
  }, [session]);

  useEffect(() => { fetchProfile(); }, [fetchProfile]);

  const firstName = displayName.split(' ')[0] || 'Friend';
  const initials = displayName
    .split(' ')
    .slice(0, 2)
    .map((n) => n[0])
    .join('')
    .toUpperCase() || '?';

  return { displayName, avatarUrl, firstName, initials, refetch: fetchProfile };
}
