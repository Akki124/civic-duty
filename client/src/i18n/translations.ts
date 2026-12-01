import type { Language } from '../types';

export interface Translations {
  appTitle: string;
  tagline: string;
  navOverview: string;
  navCitizen: string;
  navAdmin: string;
  navOfficer: string;
  heroBadge: string;
  heroTitle: string;
  heroSubtitle: string;
  reportIssueBtn: string;
  openAdminBtn: string;
  openOfficerBtn: string;
  citizenPortalTitle: string;
  citizenPortalSub: string;
  tabRegister: string;
  tabTrack: string;
  citizenNameLabel: string;
  citizenPhoneLabel: string;
  wardLabel: string;
  addressLabel: string;
  descriptionLabel: string;
  descriptionPlaceholder: string;
  voiceBtnStart: string;
  voiceBtnStop: string;
  uploadPhotoLabel: string;
  analyzeAiBtn: string;
  submitComplaintBtn: string;
  aiPreviewTitle: string;
  duplicateAlertTitle: string;
  trackSearchPlaceholder: string;
  adminTitle: string;
  adminSub: string;
  officerTitle: string;
  officerSub: string;
  beforeAfterTitle: string;
  markResolvedBtn: string;
  saveProgressBtn: string;
}

export const TRANSLATIONS: Record<Language, Translations> = {
  en: {
    appTitle: 'Civic Duty',
    tagline: 'Your Voice, Your City, Your Change.',
    navOverview: 'Overview',
    navCitizen: 'Citizen Portal',
    navAdmin: 'Admin Dashboard',
    navOfficer: 'Officer Portal',
    heroBadge: 'Powered by Google Gemini AI • EN / हिं / मर',
    heroTitle: 'Smarter, Transparent Civic Complaint Resolution',
    heroSubtitle:
      'Report potholes, garbage, water leaks, drainage, and streetlight issues via text, photo, or voice in Marathi, Hindi, or English. AI classifies, prioritizes, detects duplicates, and verifies resolution.',
    reportIssueBtn: 'Report a Civic Issue',
    openAdminBtn: 'Admin Command Center',
    openOfficerBtn: 'Officer Field Portal',
    citizenPortalTitle: 'Citizen Portal',
    citizenPortalSub: 'Submit complaints with photo, GPS location, or voice and track live resolution progress.',
    tabRegister: 'Register Complaint',
    tabTrack: 'Track Complaints',
    citizenNameLabel: 'Your Name',
    citizenPhoneLabel: 'Mobile Number',
    wardLabel: 'Municipal Ward',
    addressLabel: 'Street / Landmark',
    descriptionLabel: 'Describe the Civic Issue (Text or Voice)',
    descriptionPlaceholder: 'e.g. Deep pothole near school gate causing traffic jam and waterlogging...',
    voiceBtnStart: 'Speak Complaint',
    voiceBtnStop: 'Listening... Tap to Stop',
    uploadPhotoLabel: 'Upload Issue Photograph',
    analyzeAiBtn: 'Preview Gemini AI Triage',
    submitComplaintBtn: 'Submit Complaint',
    aiPreviewTitle: 'Gemini AI Triage & Routing',
    duplicateAlertTitle: 'Potential Duplicate Local Issues Detected',
    trackSearchPlaceholder: 'Search by Ticket ID (CD-2026-001), ward, or keyword...',
    adminTitle: 'Admin Command Dashboard',
    adminSub: 'Monitor priorities, assign departments, merge duplicate clusters, and analyze civic heatmaps.',
    officerTitle: 'Department & Officer Portal',
    officerSub: 'Inspect assigned field tickets, update progress, and upload after-resolution photos for AI verification.',
    beforeAfterTitle: 'AI Before & After Resolution Verification',
    markResolvedBtn: 'Mark Resolved & Verify with AI',
    saveProgressBtn: 'Save Progress Update',
  },
  hi: {
    appTitle: 'सिविक ड्यूटी',
    tagline: 'आपकी आवाज़, आपका शहर, आपका बदलाव।',
    navOverview: 'अवलोकन',
    navCitizen: 'नागरिक पोर्टल',
    navAdmin: 'एडमिन डैशबोर्ड',
    navOfficer: 'अधिकारी पोर्टल',
    heroBadge: 'Google Gemini AI द्वारा संचालित • EN / हिं / मर',
    heroTitle: 'स्मार्ट और पारदर्शी नागरिक शिकायत निवारण',
    heroSubtitle:
      'गड्ढे, कचरा, पानी रिसाव, नाली और स्ट्रीटलाइट जैसी समस्याएं मराठी, हिंदी या अंग्रेजी में टेक्स्ट, फोटो या आवाज़ से दर्ज करें।',
    reportIssueBtn: 'शिकायत दर्ज करें',
    openAdminBtn: 'एडमिन डैशबोर्ड खोलें',
    openOfficerBtn: 'अधिकारी पोर्टल',
    citizenPortalTitle: 'नागरिक पोर्टल',
    citizenPortalSub: 'फोटो, लोकेशन या आवाज़ से शिकायत दर्ज करें और लाइव स्थिति ट्रैक करें।',
    tabRegister: 'शिकायत दर्ज करें',
    tabTrack: 'शिकायत ट्रैक करें',
    citizenNameLabel: 'आपका नाम',
    citizenPhoneLabel: 'मोबाइल नंबर',
    wardLabel: 'नगर वार्ड',
    addressLabel: 'सड़क / नजदीकी स्थान',
    descriptionLabel: 'समस्या का विवरण (टेक्स्ट या आवाज़)',
    descriptionPlaceholder: 'उदा. मुख्य सड़क पर बड़ा गड्ढा है जिससे ट्रैफिक और दुर्घटना का खतरा है...',
    voiceBtnStart: 'बोलकर दर्ज करें',
    voiceBtnStop: 'सुन रहे हैं... रोकने के लिए दबाएं',
    uploadPhotoLabel: 'समस्या की फोटो अपलोड करें',
    analyzeAiBtn: 'Gemini AI विश्लेषण देखें',
    submitComplaintBtn: 'शिकायत सबमिट करें',
    aiPreviewTitle: 'Gemini AI वर्गीकरण और विभाग सुझाव',
    duplicateAlertTitle: 'समान स्थानीय शिकायतें मिलीं',
    trackSearchPlaceholder: 'टिकट आईडी (CD-2026-001), वार्ड या शब्द से खोजें...',
    adminTitle: 'एडमिन कमांड डैशबोर्ड',
    adminSub: 'प्राथमिकता जांचें, विभाग सौंपें, डुप्लिकेट मिलाएं और हीटमैप विश्लेषण देखें।',
    officerTitle: 'विभाग एवं अधिकारी पोर्टल',
    officerSub: 'सौंपी गई शिकायतें देखें, प्रगति अपडेट करें और समाधान के बाद की फोटो अपलोड करें।',
    beforeAfterTitle: 'AI पहले और बाद की फोटो सत्यापन',
    markResolvedBtn: 'हल घोषित करें व AI से जांचें',
    saveProgressBtn: 'प्रगति अपडेट सहेजें',
  },
  mr: {
    appTitle: 'सिव्हिक ड्यूटी',
    tagline: 'तुमचा आवाज, तुमचे शहर, तुमचा बदल.',
    navOverview: 'आढावा',
    navCitizen: 'नागरिक पोर्टल',
    navAdmin: 'प्रशासक डॅशबोर्ड',
    navOfficer: 'अधिकारी पोर्टल',
    heroBadge: 'Google Gemini AI समर्थित • EN / हिं / मर',
    heroTitle: 'स्मार्ट आणि पारदर्शक नागरी तक्रार निवारण',
    heroSubtitle:
      'खड्डे, कचरा, पाणी गळती, गटार आणि पथदिवे यांसारख्या समस्या मराठी, हिंदी किंवा इंग्रजीतून मजकूर, फोटो किंवा आवाजाद्वारे नोंदवा.',
    reportIssueBtn: 'तक्रार नोंदवा',
    openAdminBtn: 'प्रशासक डॅशबोर्ड',
    openOfficerBtn: 'अधिकारी पोर्टल',
    citizenPortalTitle: 'नागरिक पोर्टल',
    citizenPortalSub: 'फोटो, लोकेशन किंवा आवाजाद्वारे तक्रार नोंदवा आणि थेट प्रगती पहा.',
    tabRegister: 'तक्रार नोंदवा',
    tabTrack: 'तक्रार स्थिती पहा',
    citizenNameLabel: 'तुमचे नाव',
    citizenPhoneLabel: 'मोबाईल क्रमांक',
    wardLabel: 'प्रभाग / वॉर्ड',
    addressLabel: 'रस्ता / जवळची खूण',
    descriptionLabel: 'समस्येचे वर्णन (मजकूर किंवा आवाज)',
    descriptionPlaceholder: 'उदा. शाळेजवळ रस्त्यावर मोठा खड्डा पडला आहे, अपघाताचा धोका आहे...',
    voiceBtnStart: 'आवाजाने तक्रार बोला',
    voiceBtnStop: 'ऐकत आहे... थांबवण्यासाठी दाबा',
    uploadPhotoLabel: 'समस्येचा फोटो अपलोड करा',
    analyzeAiBtn: 'Gemini AI विश्लेषण पहा',
    submitComplaintBtn: 'तक्रार सबमिट करा',
    aiPreviewTitle: 'Gemini AI वर्गीकरण व विभाग शिफारस',
    duplicateAlertTitle: 'याच परिसरातील संभाव्य डुप्लिकेट तक्रारी',
    trackSearchPlaceholder: 'तिकीट क्रमांक (CD-2026-001), वॉर्ड किंवा शब्दाने शोधा...',
    adminTitle: 'प्रशासक नियंत्रण डॅशबोर्ड',
    adminSub: 'प्राधान्यक्रम पहा, विभाग नेमा, डुप्लिकेट तपासा आणि हीटमॅप विश्लेषण पहा.',
    officerTitle: 'विभाग व अधिकारी पोर्टल',
    officerSub: 'नेमलेल्या तक्रारी पहा, काम अद्ययावत करा आणि निराकरणानंतरचा फोटो अपलोड करा.',
    beforeAfterTitle: 'AI आधी आणि नंतर फोटो पडताळणी',
    markResolvedBtn: 'निराकरण पूर्ण करा व AI पडताळणी करा',
    saveProgressBtn: 'प्रगती जतन करा',
  },
};
