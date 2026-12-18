import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { FiSearch, FiMessageSquare, FiArrowRight, FiPaperclip, FiRefreshCw, FiEye, FiShield } from 'react-icons/fi';
import { api } from '../../../services/api';
import defaultAvatar from '../../../assets/default-avatar.svg';
import './AdminChat.css';

const PAGE_SIZE = 25;
const ROLE_LABELS = { freelancer: 'مستقل', client: 'صاحب عمل' };

const timeLabel = (iso) => {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toDateString() === new Date().toDateString()
    ? d.toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' })
    : d.toLocaleDateString('ar-EG', { day: 'numeric', month: 'short', year: 'numeric' });
};
const profilePath = (p) => (p?.role === 'freelancer' ? `/freelancers/${p.id}` : `/clients/${p?.id}`);

/**
 * Read-only view of conversations between clients and freelancers, for
 * moderation and dispute handling. Nothing here marks messages as read or
 * lets an admin write in someone else's conversation, and the server records
 * every conversation an admin opens in the audit log.
 */
export default function AdminMonitorTab() {
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [list, setList] = useState({ items: [], page: 1, totalPages: 1, total: 0 });
  const [listState, setListState] = useState('loading');
  const [active, setActive] = useState(null);
  const [messages, setMessages] = useState([]);
  const [hasMore, setHasMore] = useState(false);
  const [chatState, setChatState] = useState('idle');

  useEffect(() => {
    const t = setTimeout(() => setQuery(search.trim()), 300);
    return () => clearTimeout(t);
  }, [search]);

  const loadList = useCallback(async (page = 1) => {
    setListState('loading');
    try {
      const data = await api.admin.monitorConversations({ search: query || undefined, page, limit: PAGE_SIZE });
      setList((prev) => (page === 1 ? data : { ...data, items: [...prev.items, ...data.items] }));
      setListState('ready');
    } catch {
      setListState('error');
    }
  }, [query]);

  useEffect(() => {
    const t = setTimeout(() => loadList(1), 0);
    return () => clearTimeout(t);
  }, [loadList]);

  const open = async (conv) => {
    setActive(conv);
    setMessages([]);
    setChatState('loading');
    try {
      const data = await api.admin.monitorMessages(conv.id, { limit: 50 });
      setMessages(data.messages);
      setHasMore(data.hasMore);
      setChatState('ready');
    } catch {
      setChatState('error');
    }
  };

  const loadOlder = async () => {
    if (!active || messages.length === 0) return;
    try {
      const data = await api.admin.monitorMessages(active.id, { before: messages[0].sentAt, limit: 50 });
      setMessages((prev) => [...data.messages, ...prev]);
      setHasMore(data.hasMore);
    } catch { /* the button stays; the admin can retry */ }
  };

  const nameOf = (senderId) => {
    if (!active) return '';
    if (senderId === active.participant1?.id) return active.participant1.fullName;
    if (senderId === active.participant2?.id) return active.participant2.fullName;
    return 'الإدارة';
  };
  // Participant 1 on the right, participant 2 on the left, as in a chat app.
  const sideOf = (senderId) => (senderId === active?.participant1?.id ? 'is-admin' : 'is-user');

  return (
    <div className="admin-tab-content">
      <div className="admin-monitor-notice" role="note">
        <FiShield aria-hidden="true" />
        <span>
          عرض للقراءة فقط لأغراض الإشراف وحل النزاعات. يُسجَّل فتح أي محادثة في سجل العمليات باسمك،
          ولا تتغير حالة القراءة لدى المستخدمين.
        </span>
      </div>

      <div className={`admin-chat ${active ? 'has-active' : ''}`}>
        <aside className="admin-chat__list" aria-label="محادثات المستخدمين">
          <div className="admin-chat__list-head">
            <h3>محادثات العملاء والمستقلين</h3>
            <p>{list.total.toLocaleString('en-US')} محادثة</p>
            <label className="admin-chat__search">
              <FiSearch aria-hidden="true" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="ابحث باسم أو بريد أحد الطرفين"
                aria-label="ابحث في محادثات المستخدمين"
              />
            </label>
          </div>

          <div className="admin-chat__threads">
            {listState === 'error' && (
              <div className="admin-chat__empty">
                <p>تعذر تحميل المحادثات.</p>
                <button type="button" className="admin-chat__retry" onClick={() => loadList(1)}>
                  <FiRefreshCw aria-hidden="true" /> إعادة المحاولة
                </button>
              </div>
            )}
            {listState === 'ready' && list.items.length === 0 && (
              <div className="admin-chat__empty">
                <FiMessageSquare className="admin-chat__empty-icon" aria-hidden="true" />
                <p>{query ? 'لا توجد محادثات مطابقة.' : 'لا توجد محادثات بين المستخدمين بعد.'}</p>
              </div>
            )}
            {list.items.map((c) => (
              <button
                type="button"
                key={c.id}
                className={`admin-chat__thread ${active?.id === c.id ? 'is-active' : ''}`}
                onClick={() => open(c)}
              >
                <span className="admin-monitor__avatars" aria-hidden="true">
                  <img src={c.participant1?.avatar || defaultAvatar} alt="" className="admin-chat__avatar" />
                  <img src={c.participant2?.avatar || defaultAvatar} alt="" className="admin-chat__avatar" />
                </span>
                <span className="admin-chat__thread-body">
                  <span className="admin-chat__thread-top">
                    <span className="admin-chat__name">{c.participant1?.fullName} ↔ {c.participant2?.fullName}</span>
                    <span className="admin-chat__time">{timeLabel(c.lastActivityAt)}</span>
                  </span>
                  <span className="admin-chat__thread-bottom">
                    <span className="admin-chat__snippet">{c.lastMessage || 'لا توجد رسائل'}</span>
                    <span className="admin-monitor__count">{c.messagesCount.toLocaleString('en-US')}</span>
                  </span>
                  {c.projectTitle && <span className="admin-monitor__project">مشروع: {c.projectTitle}</span>}
                </span>
              </button>
            ))}
            {listState === 'loading' && (
              <div className="admin-chat__empty"><span className="admin-chat__spinner" aria-hidden="true" /> جارٍ التحميل...</div>
            )}
            {listState === 'ready' && list.page < list.totalPages && (
              <button type="button" className="admin-chat__retry admin-monitor__more" onClick={() => loadList(list.page + 1)}>
                عرض المزيد
              </button>
            )}
          </div>
        </aside>

        <section className="admin-chat__pane" aria-label="المحادثة">
          {!active ? (
            <div className="admin-chat__placeholder">
              <FiEye aria-hidden="true" />
              <p>اختر محادثة لعرضها.</p>
            </div>
          ) : (
            <>
              <header className="admin-chat__head">
                <button type="button" className="admin-chat__back" onClick={() => setActive(null)} aria-label="العودة إلى المحادثات">
                  <FiArrowRight />
                </button>
                <div className="admin-chat__head-text admin-monitor__parties">
                  {[active.participant1, active.participant2].filter(Boolean).map((p) => (
                    <Link key={p.id} to={profilePath(p)} target="_blank" rel="noopener noreferrer" className="admin-monitor__party">
                      <img src={p.avatar || defaultAvatar} alt="" className="admin-chat__avatar" />
                      <span>
                        <strong>{p.fullName}</strong>
                        <small>{ROLE_LABELS[p.role] || ''} · <span dir="ltr">{p.email}</span></small>
                      </span>
                    </Link>
                  ))}
                </div>
                {active.projectId && (
                  <Link to={`/projects/${active.projectId}`} className="admin-chat__profile" target="_blank" rel="noopener noreferrer">
                    <span>المشروع</span>
                  </Link>
                )}
              </header>

              <div className="admin-chat__feed">
                {hasMore && (
                  <button type="button" className="admin-chat__retry admin-monitor__more" onClick={loadOlder}>تحميل رسائل أقدم</button>
                )}
                {chatState === 'loading' && (
                  <div className="admin-chat__empty"><span className="admin-chat__spinner" aria-hidden="true" /> جارٍ تحميل الرسائل...</div>
                )}
                {chatState === 'error' && <div className="admin-chat__empty"><p>تعذر تحميل الرسائل.</p></div>}
                {chatState === 'ready' && messages.length === 0 && <div className="admin-chat__empty"><p>لا توجد رسائل في هذه المحادثة.</p></div>}
                {messages.map((m) => (
                  <div key={m.id} className={`admin-chat__row ${sideOf(m.senderId)}`}>
                    <div className="admin-chat__bubble">
                      <span className="admin-monitor__sender">{nameOf(m.senderId)}</span>
                      {m.body && <p className="admin-chat__text">{m.body}</p>}
                      {m.attachments?.length > 0 && (
                        <div className="admin-chat__files">
                          {m.attachments.map((f) => (
                            <button type="button" key={f.id} className="admin-chat__file" onClick={() => api.uploads.open(f).catch(() => {})}>
                              <FiPaperclip aria-hidden="true" />
                              <span>{f.name}</span>
                            </button>
                          ))}
                        </div>
                      )}
                      <span className="admin-chat__meta">{timeLabel(m.sentAt)}{m.isRead ? ' · مقروءة' : ''}</span>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </section>
      </div>
    </div>
  );
}
