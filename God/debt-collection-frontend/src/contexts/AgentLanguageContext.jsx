import { createContext, useContext } from 'react';

export const AgentLanguageContext=createContext({language:'en',setLanguage:()=>{},t:value=>value});

const swahili={
  'Dashboard':'Dashibodi','My Accounts':'Akaunti Zangu','My Campaigns':'Kampeni Zangu','My Tasks':'Kazi Zangu',
  'Payments':'Malipo','My Performance':'Utendaji Wangu','Notifications':'Arifa','My Account':'Akaunti Yangu',
  'Telephony':'Simu','SMS':'Ujumbe','Refresh':'Onyesha upya','Refreshing...':'Inasasisha...',
  'Assigned accounts':'Akaunti nilizokabidhiwa','Contacted today':'Nimewasiliana leo','Collected today':'Nimekusanya leo',
  'Pending follow-ups':'Ufuatiliaji unaosubiri','Search account or customer':'Tafuta akaunti au mteja',
  'Open work':'Kazi zilizo wazi','All statuses':'Hali zote','All campaigns':'Kampeni zote','All priorities':'Vipaumbele vyote',
  'Profile':'Wasifu','Preferences & notifications':'Mapendeleo na arifa','Security':'Usalama',
  'Change photo':'Badilisha picha','Save preferences':'Hifadhi mapendeleo','Saving…':'Inahifadhi…',
  'Default dashboard after sign-in':'Dashibodi ya kuanza','Language':'Lugha','Time zone':'Saa za eneo',
  'Choose a date range':'Chagua kipindi','Apply dates':'Tumia tarehe','From':'Kuanzia','Through':'Hadi',
  'Record a payment on this account':'Rekodi malipo kwenye akaunti hii','Save payment':'Hifadhi malipo',
  'Open notification center':'Fungua kituo cha arifa','All':'Zote','Unread':'Hazijasomwa','Read':'Zimesomwa',
  'Today':'Leo','Overdue':'Yaliyochelewa','Upcoming':'Yanayokuja','Completed':'Yamekamilika',
  'Assigned portfolio':'Kwingineko niliyopewa','Total assigned accounts':'Jumla ya akaunti nilizopewa',
  'Promises due today':'Ahadi zinazolipwa leo','Collected by me this month':'Niliyokusanya mwezi huu',
  'All accounts':'Akaunti zote','Not contacted':'Hazijawasiliana',
  'PTP due':'Ahadi ya malipo inadaiwa','High balance':'Salio kubwa','Notification center':'Kituo cha arifa',
  'My profile':'Wasifu wangu','Payment history':'Historia ya malipo','Your daily to-do list':'Orodha ya kazi za leo',
  'Your assigned portfolio':'Kwingineko niliyopewa','Your records':'Rekodi zangu','Individual results':'Matokeo yangu',
  'Collection worklist':'Orodha ya kazi za ukusanyaji','Record payment on this account':'Rekodi malipo kwenye akaunti hii',
  'Tasks due today':'Kazi zinazotakiwa leo','Overdue tasks':'Kazi zilizochelewa','Completed today':'Zilizokamilika leo',
  'Active campaigns':'Kampeni zinazoendelea','Accounts still to work':'Akaunti za kufanyia kazi','Collected in campaigns this month':'Iliyokusanywa kwenye kampeni mwezi huu',
  'Daily collections':'Makusanyo ya kila siku','Collected in this period':'Iliyokusanywa katika kipindi hiki',
  'Payments recorded':'Malipo yaliyorekodiwa','Collection attempts':'Majaribio ya ukusanyaji','Accounts contacted':'Akaunti zilizowasiliana',
  'Promises to pay':'Ahadi za kulipa','Broken promises':'Ahadi zilizovunjika','Campaign progress':'Maendeleo ya kampeni',
  'Performance snapshot':'Muhtasari wa utendaji','Your progress':'Maendeleo yako','Today’s priorities':'Vipaumbele vya leo',
  'Total outstanding':'Jumla inayodaiwa','Overdue follow-ups':'Ufuatiliaji uliochelewa','Not yet contacted':'Bado hazijawasiliana',
  'Worked today':'Zilizofanyiwa kazi leo','Actions':'Vitendo','Last contact':'Mawasiliano ya mwisho','Outstanding':'Inayodaiwa',
  'Campaign':'Kampeni','Priority':'Kipaumbele','Status':'Hali','Account / customer':'Akaunti / mteja',
  'View / Note':'Tazama / dokezo','Pay':'Lipa','Today’s collection activities':'Shughuli za ukusanyaji za leo'
};

export function translateAgent(language,value){return language==='sw'?(swahili[value]||value):value;}

export function useAgentLanguage(){
  const context=useContext(AgentLanguageContext);
  return {...context,t:value=>translateAgent(context.language,value)};
}
