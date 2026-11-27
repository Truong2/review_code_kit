import { useEffect, useState } from 'react';
import { Spinner } from '../../../components/Spinner';
import { useUsers } from '../hooks/useUsers';
import { useUserStore } from '../store/userStore';

export function UserList() {
  const [keyword, setKeyword] = useState('');
  const [compact, setCompact] = useState(window.innerWidth < 768);
  const { data, isPending } = useUsers(keyword);
  const users = useUserStore((s) => s.users);
  const setUsers = useUserStore((s) => s.setUsers);

  useEffect(() => {
    if (data) setUsers(data);
  }, [data, setUsers]);

  useEffect(() => {
    window.addEventListener('resize', () => setCompact(window.innerWidth < 768));
  }, []);

  if (isPending) return <Spinner />;

  return (
    <div>
      <input value={keyword} onChange={(e) => setKeyword(e.target.value)} placeholder="Tìm theo tên" />
      <ul>
        {users.map((u) => (
          <li key={u.id}>
            <strong>{u.name}</strong> {compact ? null : u.email}
            <div dangerouslySetInnerHTML={{ __html: u.bio }} />
          </li>
        ))}
      </ul>
    </div>
  );
}
