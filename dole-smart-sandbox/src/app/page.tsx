'use client';

import React, { useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import { supabase } from '@/lib/supabaseClient';
import {
  Bell, MapPin, Users, Home, BarChart2, CreditCard, GraduationCap,
  Activity, Map as MapIcon, BookOpen, UserCheck, LayoutGrid, ChevronRight, Info
} from 'lucide-react';

const MapSystemComponent = dynamic(
  () => import('@/components/MapSystem'),
  { ssr: false, loading: () => <div style={{ padding: '2rem', textAlign: 'center' }}>กำลังโหลดแผนที่ GIS...</div> }
);

type Village = { id: string; name: string; population: number; households: number; ai_insight_text: string; ai_trend_percent: number; };
type Needs = { id: string; need_description: string; matched_teacher_name: string; suggested_budget: number; status: string; };

export default function App() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [village, setVillage] = useState<Village | null>(null);
  const [needs, setNeeds] = useState<Needs[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadData() {
      const { data: vData } = await supabase.from('villages').select('*').limit(1).single();
      if (vData) {
        setVillage(vData);
        const { data: nData } = await supabase.from('needs_assessment').select('*').eq('village_id', vData.id);
        if (nData) setNeeds(nData);
      }
      setLoading(false);
    }
    loadData();
  }, []);

  if (loading) return <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--primary-blue)' }}>กำลังโหลดข้อมูล...</div>;
  if (!village) return <div style={{ padding: '2rem', textAlign: 'center', color: 'red' }}>ไม่พบข้อมูลหมู่บ้าน ⚠️ โหลดฐานข้อมูลล้มเหลว หรือยังไม่ได้รัน Script</div>;

  return (
    <>
      <header className="header animate-in">
        <h1>
          <div style={{ color: "var(--brand-blue)" }}>
            <LayoutGrid size={24} />
          </div>
          DOLE Smart
        </h1>
        <button style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--primary-blue)' }}>
          <Bell size={24} />
        </button>
      </header>

      <main style={{ paddingBottom: '90px' }}>
        {activeTab === 'dashboard' && (
          <DashboardView village={village} onMapClick={() => setActiveTab('map')} />
        )}

        {activeTab === 'map' && (
          <div className="animate-in" style={{ padding: '0 1rem' }}>
            <div className="section-title" style={{ marginBottom: '1rem', padding: 0 }}>
              <MapIcon size={20} /> ระบบสืบค้นพิกัด GIS
            </div>
            <MapSystemComponent villageId={village.id} />
          </div>
        )}

        {(activeTab === 'learning' || activeTab === 'teacher') && (
          <div className="animate-in" style={{ padding: '0 1rem' }}>
            <div className="section-title" style={{ marginBottom: '1rem', padding: 0 }}>
              <BookOpen size={20} /> AI Skill Matching & Needs
            </div>
            <NeedsAssessmentView needs={needs} />
          </div>
        )}
      </main>

      <nav className="bottom-nav">
        <button className={`nav-item ${activeTab === 'dashboard' ? 'active' : ''}`} onClick={() => setActiveTab('dashboard')}>
          <LayoutGrid size={24} /> <span>Dashboard</span>
        </button>
        <button className={`nav-item ${activeTab === 'map' ? 'active' : ''}`} onClick={() => setActiveTab('map')}>
          <MapIcon size={24} /> <span>Map GIS</span>
        </button>
        <button className={`nav-item ${activeTab === 'learning' ? 'active' : ''}`} onClick={() => setActiveTab('learning')}>
          <BookOpen size={24} /> <span>Learning</span>
        </button>
        <button className={`nav-item ${activeTab === 'teacher' ? 'active' : ''}`} onClick={() => setActiveTab('teacher')}>
          <UserCheck size={24} /> <span>Teacher</span>
        </button>
      </nav>
    </>
  );
}

function DashboardView({ village, onMapClick }: { village: Village, onMapClick: () => void }) {
  return (
    <>
      <section className="page-title-section animate-in delay-1">
        <div className="profile-chip">
          <MapPin size={12} /> Smart Village Profile
        </div>
        <h2 className="village-title">{village.name}</h2>
        <p className="village-subtitle">ภาพรวมข้อมูลและการวิเคราะห์เชิงทำนาย</p>
      </section>

      <section className="stats-grid animate-in delay-2">
        <div className="stat-card">
          <div className="stat-icon"><Users size={20} /></div>
          <div className="stat-label">ประชากร</div>
          <div className="stat-value">{village.population} <span className="stat-unit">คน</span></div>
        </div>
        <div className="stat-card">
          <div className="stat-icon"><Home size={20} /></div>
          <div className="stat-label">ครัวเรือน</div>
          <div className="stat-value">{village.households} <span className="stat-unit">หลัง</span></div>
        </div>
      </section>

      <section className="ai-card animate-in delay-3">
        <div className="ai-header">
          <span style={{ color: 'var(--accent-green)' }}>✨</span> AI Predictive Insights
        </div>
        <div className="ai-content">
          <div className="ai-text">{village.ai_insight_text}</div>
          <div className="ai-chart-mock">
            <div className="chart-bar" style={{ height: '40%' }}></div>
            <div className="chart-bar" style={{ height: '60%' }}></div>
            <div className="chart-bar active" style={{ height: '100%' }}></div>
          </div>
        </div>
      </section>

      <h3 className="section-title animate-in delay-4">
        <BarChart2 size={20} /> มิติการพัฒนา 6 ด้าน
      </h3>

      <section className="dimensions-list animate-in delay-4">
        <DimensionItem icon={<Info size={20} />} th="ข้อมูลทั่วไป" en="General Info" />
        <DimensionItem icon={<Users size={20} />} th="ประชากร" en="Population" />
        <DimensionItem icon={<Users size={20} />} th="สังคม" en="Social" />
        <DimensionItem icon={<CreditCard size={20} />} th="เศรษฐกิจ" en="Economic" />
        <DimensionItem icon={<GraduationCap size={20} />} th="การศึกษา" en="Education" />
        <DimensionItem icon={<Activity size={20} />} th="สาธารณสุข" en="Healthcare" />
      </section>

      <section className="map-card animate-in delay-4">
        <button className="map-button" onClick={onMapClick}>
          <MapIcon size={18} /> สำรวจแผนที่หมู่บ้าน
        </button>
      </section>
    </>
  );
}

function DimensionItem({ icon, th, en }: { icon: React.ReactNode; th: string; en: string }) {
  return (
    <div className="dimension-item">
      <div className="dimension-info">
        <div className="dimension-icon">{icon}</div>
        <div className="dimension-text">
          <div className="dim-name-th">{th}</div>
          <div className="dim-name-en">{en}</div>
        </div>
      </div>
      <ChevronRight size={20} className="dimension-chevron" />
    </div>
  );
}

function NeedsAssessmentView({ needs }: { needs: Needs[] }) {
  if (needs.length === 0) return <div style={{ padding: '2rem', textAlign: 'center' }}>ไม่มีข้อมูลความต้องการ</div>;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', marginBottom: '2rem' }}>
      {needs.map(need => (
        <div key={need.id} style={{ background: 'white', padding: '1.25rem', borderRadius: '1rem', boxShadow: 'var(--shadow-md)' }}>
          <div style={{ fontSize: '0.85rem', color: 'var(--primary-blue)', fontWeight: 600, marginBottom: '0.25rem', display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
            <span>✨</span> Needs Assessment
          </div>
          <div style={{ fontWeight: 700, fontSize: '1.1rem', marginBottom: '1.25rem', color: 'var(--text-primary)' }}>
            {need.need_description}
          </div>

          <div style={{ background: 'var(--secondary-bg)', padding: '1rem', borderRadius: '0.75rem', marginBottom: '1.25rem' }}>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>AI Skill Matching: คู่สอนที่เหมาะสม</div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontWeight: 600, marginTop: '0.5rem', color: 'var(--primary-blue)' }}>
              <UserCheck size={18} /> {need.matched_teacher_name}
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px solid #edf2f7', paddingTop: '1rem' }}>
            <div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>Budget Suggestion (AI)</div>
              <div style={{ fontWeight: 800, color: '#059669', fontSize: '1.1rem' }}>
                ฿{need.suggested_budget.toLocaleString()}
              </div>
            </div>
            <div style={{ background: need.status === 'matched' ? '#d1fae5' : '#fef3c7', color: need.status === 'matched' ? '#065f46' : '#92400e', padding: '0.35rem 0.85rem', borderRadius: '20px', fontSize: '0.75rem', fontWeight: 700 }}>
              {need.status.toUpperCase()}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
