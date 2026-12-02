import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import api from '../services/api';
import { AgentLanguageContext, translateAgent } from './AgentLanguageContext';
const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [tenantModules, setTenantModules] = useState({});
  const [tenantModulesLoading, setTenantModulesLoading] = useState(false);
  const [tenantProfile, setTenantProfile] = useState(null);
  const [agentLanguage,setAgentLanguageState]=useState(()=>localStorage.getItem('agentLanguage')||'en');
  const setAgentLanguage=useCallback((language)=>{const next=language==='sw'?'sw':'en';setAgentLanguageState(next);localStorage.setItem('agentLanguage',next)},[]);
  useEffect(() => { const storedUser = localStorage.getItem('user'); const token = localStorage.getItem('token'); if (storedUser && token) { const parsedUser = JSON.parse(storedUser); setTenantModulesLoading(parsedUser.role !== 'SUPER_ADMIN'); setUser(parsedUser); } else { setTenantModulesLoading(false); } setLoading(false); }, []);
  useEffect(() => {
    const tenantId = user?.tenant_id ?? user?.tenantId;
    if (!tenantId || user?.role === 'SUPER_ADMIN') { setTenantProfile(null); localStorage.removeItem('activeTenantCurrency'); localStorage.removeItem('activeTenantTimezone'); localStorage.removeItem('activeTenantDateFormat'); return; }
    let active = true;
    api.get(`/tenants/${tenantId}`).then((response) => { if (active) { const profile=response.data?.data || null; setTenantProfile(profile); if (profile) { localStorage.setItem('activeTenantCurrency', profile.currency || 'KES'); localStorage.setItem('activeTenantTimezone', profile.timezone || 'Africa/Nairobi'); localStorage.setItem('activeTenantDateFormat', profile.date_format || 'DD/MM/YYYY'); } } }).catch(() => { if (active) setTenantProfile(null); });
    return () => { active = false; };
  }, [user?.tenant_id, user?.tenantId, user?.role]);

  const refreshTenantModules = useCallback(async () => {
    if (!user || user.role === 'SUPER_ADMIN') {
      setTenantModules({});
      setTenantModulesLoading(false);
      return;
    }
    setTenantModulesLoading(true);
    try {
      const response = await api.get('/tenant-modules/me');
      setTenantModules(response.data?.data || {});
    } catch {
      setTenantModules({});
    } finally {
      setTenantModulesLoading(false);
    }
  }, [user?.role, user?.tenant_id, user?.tenantId]);

  useEffect(() => { refreshTenantModules(); }, [refreshTenantModules]);

  useEffect(() => {
    if (!user || user.role === 'SUPER_ADMIN') return undefined;
    const refreshWhenVisible = () => {
      if (document.visibilityState === 'visible') refreshTenantModules();
    };
    window.addEventListener('focus', refreshWhenVisible);
    document.addEventListener('visibilitychange', refreshWhenVisible);
    return () => {
      window.removeEventListener('focus', refreshWhenVisible);
      document.removeEventListener('visibilitychange', refreshWhenVisible);
    };
  }, [user?.role, refreshTenantModules]);
  const updateUser = useCallback((updates) => setUser(current => { if (!current) return current; const next = { ...current, ...updates }; localStorage.setItem('user', JSON.stringify(next)); return next; }), []);
  const completeLogin = ({accessToken,user:loggedInUser}) => { localStorage.setItem('token',accessToken);localStorage.setItem('user',JSON.stringify(loggedInUser));setTenantModulesLoading(loggedInUser.role!=='SUPER_ADMIN');setUser(loggedInUser);return loggedInUser; };
  const login = async (email, password, mfaCode) => { const response = await api.post('/auth/login', { email, password, ...(mfaCode?{mfa_code:mfaCode}:{}) }); const data=response.data.data;if(data?.mfa_setup_required)return {mfaSetupRequired:true,setupToken:data.setupToken,user:data.user};return completeLogin(data); };
  const logout = async () => { if(user?.role==='AGENT'){try{await api.patch('/agent-workspace/me/status',{status:'OFFLINE'});}catch{/* The local session must still end if presence cannot sync. */}} sessionStorage.removeItem('agentPresenceSession');localStorage.removeItem('token'); localStorage.removeItem('user'); setTenantModules({}); setTenantProfile(null); localStorage.removeItem('activeTenantCurrency'); localStorage.removeItem('activeTenantTimezone'); localStorage.removeItem('activeTenantDateFormat'); localStorage.removeItem('agentLanguage');setAgentLanguageState('en');setUser(null); };
  const languageValue={language:agentLanguage,setLanguage:setAgentLanguage,t:value=>translateAgent(agentLanguage,value)};
  return <AuthContext.Provider value={{ user, login, completeLogin, updateUser, logout, loading, tenantModules, tenantModulesLoading, refreshTenantModules, tenantProfile, isAuthenticated: !!user, isSuperAdmin: user?.role === 'SUPER_ADMIN', isTenantAdmin: user?.role === 'TENANT_ADMIN' }}><AgentLanguageContext.Provider value={languageValue}>{children}</AgentLanguageContext.Provider></AuthContext.Provider>;
};
export const useAuth = () => { const context = useContext(AuthContext); if (!context) throw new Error('useAuth must be used within AuthProvider'); return context; };
