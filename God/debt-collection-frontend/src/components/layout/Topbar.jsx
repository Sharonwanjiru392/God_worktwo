import { useEffect, useRef, useState } from 'react';
import { Bell, Check, X, Menu } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useTheme } from '../../contexts/ThemeContext';
import { useNavigate } from 'react-router-dom';
import api from '../../services/api';
import {getTenantNotifications,markTenantNotificationRead} from '../../services/tenantNotificationService';
import {
  getSubscriptionNotifications,
  updateSubscriptionNotificationReadStatus
} from '../../services/subscriptionNotificationService';

const Topbar = ({ onMenuClick }) => {
  const { user, logout } = useAuth();
  const { toggleTheme, isDark } = useTheme();
  const navigate = useNavigate();

  const [notifications, setNotifications] = useState([]);
  const [showNotifications, setShowNotifications] = useState(false);
  const [loadingNotifications, setLoadingNotifications] = useState(false);
  const [tenantNotifications,setTenantNotifications]=useState([]);
  const [tenantUnreadCount,setTenantUnreadCount]=useState(0);
  const [showTenantNotifications,setShowTenantNotifications]=useState(false);
  const [loadingTenantNotifications,setLoadingTenantNotifications]=useState(false);

  const notificationRef = useRef(null);
  const tenantNotificationRef=useRef(null);

  const isSuperAdmin = user?.role === 'SUPER_ADMIN';

  const unreadCount = notifications.filter(
    (notification) => !notification.is_read
  ).length;

  const loadNotifications = async () => {
    if (!isSuperAdmin) {
      return;
    }

    try {
      setLoadingNotifications(true);

      const response = await getSubscriptionNotifications();

      if (response?.success) {
        setNotifications(response.notifications || []);
      }
    } catch (error) {
      console.error('Failed to load notifications:', error);
    } finally {
      setLoadingNotifications(false);
    }
  };

  const loadTenantNotifications=async()=>{try{setLoadingTenantNotifications(true);const response=await getTenantNotifications();const items=response?.data?.notifications||response?.notifications||response?.data||[];setTenantNotifications(Array.isArray(items)?items:[]);setTenantUnreadCount(Number(response?.data?.unread_count??items.filter(item=>!item.is_read).length));}catch(error){console.error('Failed to load tenant notifications:',error);}finally{setLoadingTenantNotifications(false)}};

  const handleTenantNotificationClick=async(notification)=>{try{if(!notification.is_read){await markTenantNotificationRead(notification.notification_id);setTenantNotifications(current=>current.map(item=>item.notification_id===notification.notification_id?{...item,is_read:true}:item));setTenantUnreadCount(value=>Math.max(0,value-1));}setShowTenantNotifications(false);if(notification.entity_type==='ACCOUNT'&&notification.entity_id)navigate(user?.role==='AGENT'?`/my-accounts`: `/accounts/${notification.entity_id}`);else if(user?.role==='AGENT')navigate('/my-notifications');}catch(error){console.error('Failed to mark tenant notification as read:',error);}};
  useEffect(() => {
    if (isSuperAdmin) {
      loadNotifications();
    }
  }, [isSuperAdmin]);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (
        notificationRef.current &&
        !notificationRef.current.contains(event.target)
      ) {
        setShowNotifications(false);
      }
      if (tenantNotificationRef.current && !tenantNotificationRef.current.contains(event.target)) {
        setShowTenantNotifications(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  const handleNotificationClick = async (notification) => {
    try {
      if (!notification.is_read) {
        await updateSubscriptionNotificationReadStatus(
          notification.notification_id,
          true
        );

        setNotifications((currentNotifications) =>
          currentNotifications.map((item) =>
            item.notification_id === notification.notification_id
              ? { ...item, is_read: true }
              : item
          )
        );
      }

      setShowNotifications(false);
      navigate('/subscription-notifications');
    } catch (error) {
      console.error('Failed to mark notification as read:', error);
    }
  };

  const handleMarkAsRead = async (notification, event) => {
    event.stopPropagation();

    try {
      await updateSubscriptionNotificationReadStatus(
        notification.notification_id,
        true
      );

      setNotifications((currentNotifications) =>
        currentNotifications.map((item) =>
          item.notification_id === notification.notification_id
            ? { ...item, is_read: true }
            : item
        )
      );
    } catch (error) {
      console.error('Failed to mark notification as read:', error);
    }
  };

  const handleViewAllNotifications = () => {
    setShowNotifications(false);
    navigate('/subscription-notifications');
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const formatNotificationDate = (date) => {
    if (!date) {
      return '';
    }

    return new Date(date).toLocaleString([], {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getNotificationTypeLabel = (type) => {
    const labels = {
      EXPIRING: 'Expiring',
      EXPIRED: 'Expired',
      PAYMENT: 'Payment',
      PAYMENT_FAILED: 'Payment Failed',
      RENEWAL: 'Renewal'
    };

    return labels[type] || type;
  };

  return (
    <header className="h-16 bg-white dark:bg-slate-900 border-b border-gray-200 dark:border-slate-700 flex items-center justify-between px-6 transition-colors">

      {/* Mobile Menu Button */}
<button
  onClick={onMenuClick}
  className="md:hidden p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-slate-800 transition"
  title="Open menu"
>
  <Menu
    size={24}
    className="text-gray-700 dark:text-slate-200"
  />
</button>

      {/* Page Title */}
      <div>
        <h2 className="text-lg font-semibold text-gray-800 dark:text-white">
          Dashboard
        </h2>
      </div>

      {/* Right Side */}
      <div className="flex items-center gap-4">

        {/* Notification Bell */}
        {isSuperAdmin && (
          <div className="relative" ref={notificationRef}>

            <button
              onClick={() => {
                setShowNotifications((current) => !current);

                if (!showNotifications) {
                  loadNotifications();
                }
              }}
              className="relative p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-slate-800 transition"
              title="Notifications"
            >
              <Bell
                size={21}
                className="text-gray-600 dark:text-slate-300"
              />

              {/* Unread Badge */}
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 bg-red-600 text-white text-[10px] font-bold rounded-full flex items-center justify-center border-2 border-white dark:border-slate-900">
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}
            </button>

            {/* Notification Dropdown */}
            {showNotifications && (
              <div className="absolute right-0 top-12 w-96 bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-700 rounded-xl shadow-xl z-50 overflow-hidden">

                {/* Header */}
                <div className="px-4 py-3 border-b border-gray-200 dark:border-slate-700 flex items-center justify-between">
                  <div>
                    <h3 className="font-semibold text-gray-800 dark:text-white">
                      Notifications
                    </h3>

                    <p className="text-xs text-gray-500 dark:text-slate-400">
  {unreadCount > 0
    ? `${unreadCount} unread notification${unreadCount === 1 ? '' : 's'}`
    : "You're all caught up"}
</p>
                  </div>

                  <button
                    onClick={() => setShowNotifications(false)}
                    className="p-1 rounded hover:bg-gray-100 dark:hover:bg-slate-800"
                  >
                    <X
                      size={17}
                      className="text-gray-500 dark:text-slate-400"
                    />
                  </button>
                </div>

                {/* Notification List */}
                <div className="max-h-96 overflow-y-auto">

                  {loadingNotifications ? (
                    <div className="px-4 py-8 text-center text-sm text-gray-500 dark:text-slate-400">
                      Loading notifications...
                    </div>
                  ) : notifications.length === 0 ? (
                    <div className="px-4 py-8 text-center">
                      <Bell
                        size={28}
                        className="mx-auto mb-2 text-gray-400 dark:text-slate-500"
                      />

                      <p className="text-sm text-gray-600 dark:text-slate-300">
                        No notifications
                      </p>

                      <p className="text-xs text-gray-400 dark:text-slate-500 mt-1">
                        New subscription activity will appear here.
                      </p>
                    </div>
                  ) : (
                    notifications.slice(0, 8).map((notification) => (
                      <div
                        key={notification.notification_id}
                        onClick={() =>
                          handleNotificationClick(notification)
                        }
                        className={`px-4 py-3 border-b border-gray-100 dark:border-slate-800 cursor-pointer hover:bg-gray-50 dark:hover:bg-slate-800 transition ${
                          !notification.is_read
                            ? 'bg-blue-50/50 dark:bg-blue-900/10'
                            : ''
                        }`}
                      >
                        <div className="flex gap-3">

                          {/* Notification Icon */}
                          <div
                            className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${
                              !notification.is_read
                                ? 'bg-blue-100 dark:bg-blue-900/30'
                                : 'bg-gray-100 dark:bg-slate-800'
                            }`}
                          >
                            <Bell
                              size={15}
                              className={
                                !notification.is_read
                                  ? 'text-blue-600 dark:text-blue-400'
                                  : 'text-gray-500 dark:text-slate-400'
                              }
                            />
                          </div>

                          {/* Content */}
                          <div className="flex-1 min-w-0">

                            <div className="flex items-start justify-between gap-2">
                              <p
                                className={`text-sm ${
                                  !notification.is_read
                                    ? 'font-semibold text-gray-800 dark:text-white'
                                    : 'font-medium text-gray-700 dark:text-slate-300'
                                }`}
                              >
                                {notification.title}
                              </p>

                              {!notification.is_read && (
                                <span className="w-2 h-2 rounded-full bg-blue-600 mt-1.5 shrink-0" />
                              )}
                            </div>

                            <p className="text-xs text-gray-500 dark:text-slate-400 mt-1 line-clamp-2">
                              {notification.message}
                            </p>

                            <div className="flex items-center justify-between mt-2">

                              <span className="text-[10px] font-medium text-gray-400 dark:text-slate-500 uppercase">
                                {getNotificationTypeLabel(
                                  notification.type
                                )}
                              </span>

                              <span className="text-[10px] text-gray-400 dark:text-slate-500">
                                {formatNotificationDate(
                                  notification.created_at
                                )}
                              </span>

                            </div>
                          </div>

                          {/* Mark Read */}
                          {!notification.is_read && (
                            <button
                              onClick={(event) =>
                                handleMarkAsRead(
                                  notification,
                                  event
                                )
                              }
                              title="Mark as read"
                              className="self-center p-1.5 rounded hover:bg-gray-200 dark:hover:bg-slate-700"
                            >
                              <Check
                                size={15}
                                className="text-gray-500 dark:text-slate-400"
                              />
                            </button>
                          )}

                        </div>
                      </div>
                    ))
                  )}

                </div>

                {/* Footer */}
                <div className="border-t border-gray-200 dark:border-slate-700 p-2">
                  <button
                    onClick={handleViewAllNotifications}
                    className="w-full py-2 text-sm font-medium text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded-lg transition"
                  >
                    View all notifications
                  </button>
                </div>

              </div>
            )}
          </div>
        )}

        {!isSuperAdmin && user && <div className="relative" ref={tenantNotificationRef}>
          <button type="button" onClick={()=>{setShowTenantNotifications(value=>!value);if(!showTenantNotifications)loadTenantNotifications();}} className="relative rounded-lg p-2 transition hover:bg-gray-100 dark:hover:bg-slate-800" title="Tenant notifications"><Bell size={21} className="text-gray-600 dark:text-slate-300"/>{tenantUnreadCount>0&&<span className="absolute -right-1 -top-1 flex h-[18px] min-w-[18px] items-center justify-center rounded-full border-2 border-white bg-red-600 px-1 text-[10px] font-bold text-white dark:border-slate-900">{tenantUnreadCount>9?'9+':tenantUnreadCount}</span>}</button>
          {showTenantNotifications&&<div className="absolute right-0 top-12 z-50 w-[min(92vw,24rem)] overflow-hidden rounded-xl border border-gray-200 bg-white shadow-xl dark:border-slate-700 dark:bg-slate-900"><div className="flex items-center justify-between border-b border-gray-200 px-4 py-3 dark:border-slate-700"><div><h3 className="font-semibold text-gray-800 dark:text-white">Notifications</h3><p className="text-xs text-gray-500 dark:text-slate-400">{tenantUnreadCount?`${tenantUnreadCount} unread`:'You are all caught up'}</p></div><button type="button" onClick={()=>setShowTenantNotifications(false)} className="rounded p-1 hover:bg-gray-100 dark:hover:bg-slate-800"><X size={17}/></button></div><div className="max-h-[min(70vh,32rem)] overflow-y-auto">{loadingTenantNotifications?<div className="px-4 py-8 text-center text-sm text-gray-500">Loading notifications…</div>:tenantNotifications.length===0?<div className="px-4 py-8 text-center text-sm text-gray-500">No notifications yet.</div>:tenantNotifications.map(notification=><button type="button" key={notification.notification_id} onClick={()=>handleTenantNotificationClick(notification)} className={`flex w-full gap-3 border-b border-gray-100 px-4 py-3 text-left hover:bg-gray-50 dark:border-slate-800 dark:hover:bg-slate-800 ${notification.is_read?'':'bg-blue-50/50 dark:bg-blue-900/10'}`}><span className="mt-1"><Bell size={15} className={notification.is_read?'text-gray-500':'text-blue-600'}/></span><span className="min-w-0 flex-1"><span className="flex items-center justify-between gap-2"><span className="text-sm font-semibold text-gray-800 dark:text-white">{notification.title}</span>{!notification.is_read&&<span className="h-2 w-2 rounded-full bg-blue-600"/>}</span><span className="mt-1 block text-xs text-gray-500 dark:text-slate-400">{notification.message}</span><span className="mt-2 block text-[10px] uppercase text-gray-400">{notification.type.replaceAll('_',' ')} · {formatNotificationDate(notification.createdAt||notification.created_at)}</span></span></button>)}</div>{user?.role==='AGENT'&&<button type="button" onClick={()=>{setShowTenantNotifications(false);navigate('/my-notifications')}} className="w-full border-t border-gray-200 px-4 py-3 text-left text-sm font-medium text-indigo-600 hover:bg-gray-50 dark:border-slate-700 dark:text-indigo-300 dark:hover:bg-slate-800">Open notification center</button>}</div>}
        </div>}
        {/* Theme Toggle */}
        <button
          onClick={toggleTheme}
          className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-slate-800 transition"
          title={isDark ? 'Switch to Light mode' : 'Switch to Dark mode'}
        >
          {isDark ? (
            <span className="text-yellow-400 text-xl">☀️</span>
          ) : (
            <span className="text-slate-600 text-xl">🌙</span>
          )}
        </button>

        {user?.role === 'AGENT' ? (
          <button type="button" onClick={() => navigate('/my-profile')} aria-label="Open my profile" title="My profile" className="inline-flex max-w-56 items-center gap-2 rounded-lg px-2 py-1.5 text-left transition hover:bg-gray-100 dark:hover:bg-slate-800">
            <span className="grid h-9 w-9 shrink-0 place-items-center overflow-hidden rounded-full bg-blue-600 text-sm font-semibold text-white">{user?.profile_photo ? <img src={`${(api.defaults.baseURL || '').replace(/\/api\/?$/, '')}${user.profile_photo}`} alt="" className="h-full w-full object-cover" /> : (user?.display_name || user?.email || 'U').charAt(0).toUpperCase()}</span>
            <span className="hidden min-w-0 sm:block"><span className="block truncate text-sm font-semibold text-gray-800 dark:text-white">{user?.display_name || user?.email?.split('@')[0] || 'Agent'}</span><span className="block text-xs text-gray-500 dark:text-slate-400">My profile</span></span>
          </button>
        ) : (
          <><div className="text-right"><p className="text-sm font-medium text-gray-800 dark:text-white">{user?.email}</p><p className="text-xs text-gray-500 dark:text-slate-400">{user?.role?.replace('_', ' ')}</p></div><div className="grid h-9 w-9 place-items-center rounded-full bg-blue-600 text-sm font-medium text-white">{user?.email?.charAt(0).toUpperCase() || 'U'}</div></>
        )}

        {/* Logout */}
        <button
          onClick={handleLogout}
          className="text-sm text-red-600 hover:text-red-700 font-medium"
        >
          Logout
        </button>

      </div>
    </header>
  );
};

export default Topbar;

