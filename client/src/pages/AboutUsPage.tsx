import React from 'react';
import { Link } from 'react-router-dom';
import {
  Award,
  Building2,
  CheckCircle2,
  HardHat,
  FileCheck2,
  Banknote,
  PhoneCall,
  MessageSquare,
  ShieldCheck,
  Users,
  ArrowRight,
  Sparkles,
} from 'lucide-react';
import { COMPANY_INFO } from '@shared/types';
import { useSettings } from '../context/SettingsContext';
import { useLanguage } from '../context/LanguageContext';

export const AboutUsPage: React.FC = () => {
  const {
    settings,
    clientsCount,
    completedProjectsCount,
    yearsExperience,
  } = useSettings();
  const staticPhone = COMPANY_INFO.phone;
  const staticPhoneUrl = `tel:${COMPANY_INFO.phone.replace(/[^\d+]/g, '')}`;
  const getStaticWhatsAppUrl = (msg?: string) =>
    msg ? `${COMPANY_INFO.whatsappUrl}?text=${encodeURIComponent(msg)}` : COMPANY_INFO.whatsappUrl;
  const { isKn } = useLanguage();

  const founderName = settings?.founderName || COMPANY_INFO.founder;
  const founderTitle = settings?.founderTitle || COMPANY_INFO.founderTitle || 'Founder & Managing Director';
  const founderPhoto = COMPANY_INFO.founderPhoto || '/founder.jpg';

  const aboutHeading =
    settings?.aboutCompanyHeading ||
    'Pioneering Bangalore’s Real Estate & Civil Construction with Unmatched Integrity';
  const aboutText =
    settings?.aboutCompanyText ||
    'With over 15 years of ground expertise, Banashankari Enterprises stands as South Bangalore’s most dependable real estate advisory and civil construction partner. From title-verified BDA plot procurement to comprehensive turnkey structural construction and KHB liaison, our hands-on leadership ensures every square foot reflects integrity, precision, and lasting family value.';

  const services = [
    {
      title: isKn ? 'ರಿಯಲ್ ಎಸ್ಟೇಟ್ & ನಿವೇಶನಗಳು' : 'Verified Real Estate',
      desc: isKn
        ? 'BDA ಅನುಮೋದಿತ ನಿವೇಶನಗಳು, ಮನೆಗಳು, ವಿಲ್ಲಾಗಳು ಮತ್ತು ಬಾಡಿಗೆ ಆಸ್ತಿಗಳು.'
        : 'Title-verified BDA & BMRDA plots, independent houses, villas, and rentals across Bengaluru.',
      icon: Building2,
      to: '/real-estate',
    },
    {
      title: isKn ? 'ಟರ್ನ್‌ಕೀ ನಿರ್ಮಾಣ' : 'Turnkey Construction',
      desc: isKn
        ? 'ಯೋಜನೆಯಿಂದ ಹಸ್ತಾಂತರದವರೆಗೆ ಪಾರದರ್ಶಕ ಗುಣಮಟ್ಟದ ಮನೆ ನಿರ್ಮಾಣ.'
        : 'End-to-end residential and commercial civil construction with stage-wise quality checks.',
      icon: HardHat,
      to: '/construction',
    },
    {
      title: isKn ? 'ಕೆ.ಹೆಚ್.ಬಿ ಆಸ್ತಿ ಸೇವೆಗಳು' : 'KHB Property Services',
      desc: isKn
        ? 'ದಾಖಲೆ ಪರಿಶೀಲನೆ, ವರ್ಗಾವಣೆ ಮತ್ತು ಕೆ.ಹೆಚ್.ಬಿ ಸಮನ್ವಯ ಬೆಂಬಲ.'
        : 'Dedicated KHB resale documentation review, transfer guidance, and title verification.',
      icon: FileCheck2,
      to: '/khb-property-services',
    },
    {
      title: isKn ? 'ಸುಲಭ ಸಾಲ ಸೇವೆಗಳು' : 'Loans Made Easy',
      desc: isKn
        ? 'ಗೃಹ ನಿರ್ಮಾಣ, ನಿವೇಶನ ಖರೀದಿ ಮತ್ತು ಆಸ್ತಿ ಸಾಲಗಳಿಗೆ ಬ್ಯಾಂಕ್ ಸಮನ್ವಯ.'
        : 'Multi-bank home, plot, construction, and LAP loan coordination through our DSA network.',
      icon: Banknote,
      to: '/loans-made-easy',
    },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-12">
      {/* Top Header */}
      <div className="text-center max-w-3xl mx-auto space-y-3">
        <span className="inline-flex items-center space-x-1.5 text-xs font-bold uppercase tracking-widest text-gold-400">
          <Sparkles className="w-3.5 h-3.5" />
          <span>{isKn ? 'ನಮ್ಮ ಬಗ್ಗೆ' : 'About Banashankari Enterprises'}</span>
        </span>
        <h1 className="font-heading text-3xl sm:text-5xl font-bold text-white leading-tight">
          {isKn ? 'ವಿಶ್ವಾಸ, ಗುಣಮಟ್ಟ ಮತ್ತು ಪಾರದರ್ಶಕತೆಯ ಪರಂಪರೆ' : 'Built on Trust, Integrity & Craftsmanship'}
        </h1>
        <p className="text-sm text-slate-300 leading-relaxed font-light">
          {isKn
            ? '2011 ರಿಂದ ಬೆಂಗಳೂರಿನಲ್ಲಿ ನಂಬಿಕಾರ್ಹ ರಿಯಲ್ ಎಸ್ಟೇಟ್ ಸಲಹೆ, ಗೃಹ ನಿರ್ಮಾಣ ಮತ್ತು ಸಾಲದ ನೆರವು.'
            : 'Serving families and property owners across Bengaluru since 2011 with transparent real estate advisory, turnkey civil construction, and documentation support.'}
        </p>
      </div>

      {/* Founder Spotlight Section */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-luxury overflow-hidden">
        <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
          {/* Founder Portrait */}
          <div className="lg:col-span-5 bg-gradient-to-br from-navy-950 via-navy-900 to-navy-950 p-6 sm:p-8 flex flex-col items-center justify-center relative">
            <div className="w-full max-w-sm aspect-[4/5] rounded-2xl overflow-hidden border-2 border-gold-400/60 shadow-2xl bg-navy-900">
              <img
                src={founderPhoto}
                alt={`${founderName} - ${founderTitle}`}
                className="w-full h-full object-cover object-top"
              />
            </div>
            <div className="mt-5 text-center space-y-1">
              <h2 className="font-heading text-xl sm:text-2xl font-bold text-white">
                {isKn ? 'ರಮೇಶ್ ಎಸ್ ಹೆಚ್' : founderName}
              </h2>
              <p className="text-xs font-bold uppercase tracking-wider text-gold-400">
                {isKn ? 'ಸಂಸ್ಥಾಪಕರು ಮತ್ತು ವ್ಯವಸ್ಥಾಪಕ ನಿರ್ದೇಶಕರು' : founderTitle}
              </p>
            </div>
          </div>

          {/* Company Story & Founder Message */}
          <div className="lg:col-span-7 p-6 sm:p-10 flex flex-col justify-between space-y-6">
            <div className="space-y-4">
              <div className="inline-flex items-center space-x-2 bg-amber-50 border border-amber-200 text-amber-800 px-3 py-1 rounded-full text-xs font-bold">
                <ShieldCheck className="w-4 h-4 text-gold-600" />
                <span>{isKn ? 'ಸಂಸ್ಥಾಪಕರ ನೇತೃತ್ವ' : 'Direct Founder Oversight'}</span>
              </div>

              <h3 className="font-heading text-2xl sm:text-3xl font-bold text-navy-900 leading-snug">
                {aboutHeading}
              </h3>

              <p className="text-sm text-slate-600 leading-relaxed">
                {aboutText}
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 text-xs text-slate-700">
                {[
                  isKn ? '100% ಶೀರ್ಷಿಕೆ ಪರಿಶೀಲಿತ ಆಸ್ತಿಗಳು' : '100% Title-Verified Listings',
                  isKn ? 'ಪಾರದರ್ಶಕ ನಿರ್ಮಾಣ ವೆಚ್ಚ ಅಂದಾಜು' : 'Transparent Construction Estimates',
                  isKn ? 'ಸಮಯಕ್ಕೆ ಸರಿಯಾಗಿ ಹಸ್ತಾಂತರ' : 'On-Time Project Handover',
                  isKn ? 'ನೇರ ಬ್ಯಾಂಕ್ ಸಾಲ ಸಮನ್ವಯ' : 'End-to-End Loan & KHB Support',
                ].map((point) => (
                  <div key={point} className="flex items-center space-x-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span className="font-semibold">{point}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Direct Action Buttons */}
            <div className="flex flex-wrap items-center gap-3 pt-4 border-t border-slate-100">
              <a
                href={getStaticWhatsAppUrl(
                  'Hello Banashankari Enterprises, I would like to connect with Ramesh S H regarding your services.'
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center space-x-2 px-5 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow transition"
              >
                <MessageSquare className="w-4 h-4" />
                <span>{isKn ? 'ವಾಟ್ಸಾಪ್‌ನಲ್ಲಿ ಸಂಪರ್ಕಿಸಿ' : 'Connect on WhatsApp'}</span>
              </a>
              <a
                href={staticPhoneUrl}
                className="inline-flex items-center space-x-2 px-5 py-3 rounded-xl bg-navy-900 hover:bg-gold-600 text-white text-xs font-bold shadow transition"
              >
                <PhoneCall className="w-4 h-4" />
                <span>{staticPhone}</span>
              </a>
              <Link
                to="/contact"
                className="inline-flex items-center space-x-1.5 px-5 py-3 rounded-xl border border-slate-300 hover:border-navy-900 text-navy-900 text-xs font-bold transition"
              >
                <span>{isKn ? 'ಸಂಪರ್ಕ ಪುಟಕ್ಕೆ ಹೋಗಿ' : 'Send an Enquiry'}</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* Key Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
        <div className="bg-navy-900/80 border border-gold-500/30 rounded-2xl p-6 text-center space-y-1.5 shadow-lg">
          <Users className="w-7 h-7 text-gold-400 mx-auto" />
          <div className="text-3xl sm:text-4xl font-bold text-white font-sans">
            {clientsCount.toLocaleString('en-IN')}+
          </div>
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-300">
            {isKn ? 'ಸಂತುಷ್ಟ ಗ್ರಾಹಕರು' : 'Happy Clients Served'}
          </p>
        </div>

        <div className="bg-navy-900/80 border border-gold-500/30 rounded-2xl p-6 text-center space-y-1.5 shadow-lg">
          <Building2 className="w-7 h-7 text-gold-400 mx-auto" />
          <div className="text-3xl sm:text-4xl font-bold text-white font-sans">
            {completedProjectsCount.toLocaleString('en-IN')}+
          </div>
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-300">
            {isKn ? 'ಪೂರ್ಣಗೊಂಡ ಯೋಜನೆಗಳು' : 'Completed Projects'}
          </p>
        </div>

        <div className="bg-navy-900/80 border border-gold-500/30 rounded-2xl p-6 text-center space-y-1.5 shadow-lg">
          <Award className="w-7 h-7 text-gold-400 mx-auto" />
          <div className="text-3xl sm:text-4xl font-bold text-white font-sans">
            {yearsExperience}+
          </div>
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-300">
            {isKn ? 'ವರ್ಷಗಳ ಅನುಭವ' : 'Years of Ground Experience'}
          </p>
        </div>
      </div>

      {/* What We Do */}
      <div className="space-y-6">
        <div className="text-center max-w-2xl mx-auto">
          <h2 className="font-heading text-2xl sm:text-3xl font-bold text-white">
            {isKn ? 'ನಮ್ಮ ಪ್ರಮುಖ ಸೇವೆಗಳು' : 'What We Do'}
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {services.map((svc) => {
            const Icon = svc.icon;
            return (
              <Link
                key={svc.to}
                to={svc.to}
                className="bg-white rounded-2xl border border-slate-200 p-6 shadow-luxury hover:shadow-xl hover:-translate-y-0.5 transition-all flex flex-col justify-between space-y-4 group"
              >
                <div className="space-y-3">
                  <div className="w-11 h-11 rounded-xl bg-navy-900 text-gold-400 flex items-center justify-center group-hover:bg-gold-500 group-hover:text-white transition">
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="font-heading font-bold text-base text-navy-900 group-hover:text-gold-600 transition">
                    {svc.title}
                  </h3>
                  <p className="text-xs text-slate-600 leading-relaxed">{svc.desc}</p>
                </div>
                <span className="inline-flex items-center space-x-1 text-xs font-bold text-navy-900 group-hover:text-gold-600">
                  <span>{isKn ? 'ಇನ್ನಷ್ಟು ನೋಡಿ' : 'Explore'}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </span>
              </Link>
            );
          })}
        </div>
      </div>
    </div>
  );
};
