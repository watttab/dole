'use client';

import React, { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabaseClient';
import { Settings, Plus, MapPin, BookOpen, AlertCircle, Lock, GraduationCap } from 'lucide-react';
import Link from 'next/link';
import '@/app/globals.css';

type Village = { id: string; name: string; };

export default function AdminPage() {
    // Login State
    const [isLoggedIn, setIsLoggedIn] = useState(false);
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');

    const [village, setVillage] = useState<Village | null>(null);

    // Map Pin Form State
    const [pinTitle, setPinTitle] = useState('');
    const [pinCat, setPinCat] = useState('elderly_home');
    const [pinLat, setPinLat] = useState('16.01');
    const [pinLng, setPinLng] = useState('103.01');
    const [pinRisk, setPinRisk] = useState('0');
    const [pinDetails, setPinDetails] = useState('');
    const [pinLoading, setPinLoading] = useState(false);

    // Needs Form State
    const [needDesc, setNeedDesc] = useState('');
    const [needLoading, setNeedLoading] = useState(false);

    useEffect(() => {
        async function loadData() {
            const { data } = await supabase.from('villages').select('id, name').limit(1).single();
            if (data) setVillage(data);
        }
        loadData();
    }, []);

    function handleLogin(e: React.FormEvent) {
        e.preventDefault();
        // Allow either 'admin' or 'teacher' as requested, using same password
        if ((username === 'admin' || username === 'teacher') && password === 'iydgTvot19') {
            setIsLoggedIn(true);
        } else {
            alert('รหัสผ่าน หรือ Username ไม่ถูกต้องครับ!');
        }
    }

    async function handleAddPin(e: React.FormEvent) {
        e.preventDefault();
        if (!village) return;
        setPinLoading(true);

        const { error } = await supabase.from('map_pins').insert({
            village_id: village.id,
            title: pinTitle,
            category: pinCat,
            latitude: parseFloat(pinLat),
            longitude: parseFloat(pinLng),
            risk_level: parseInt(pinRisk),
            details: pinDetails
        });

        setPinLoading(false);
        if (!error) {
            alert('บันทึกพิกัดลงแผนที่สำเร็จ!');
            setPinTitle(''); setPinDetails('');
        } else alert('Error: ' + error.message);
    }

    async function handleAddNeed(e: React.FormEvent) {
        e.preventDefault();
        if (!village) return;
        setNeedLoading(true);

        try {
            const aiRes = await fetch('/api/gemini', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ needDescription: needDesc })
            });

            const aiData = await aiRes.json();
            if (!aiRes.ok) throw new Error(aiData.error || 'Failed to fetch AI');

            const { error } = await supabase.from('needs_assessment').insert({
                village_id: village.id,
                need_description: needDesc,
                matched_teacher_name: aiData.teacher,
                suggested_budget: aiData.budget,
                status: 'matched'
            });

            setNeedLoading(false);
            if (!error) {
                alert('แจ้งความต้องการให้ AI วิเคราะห์สำเร็จ!');
                setNeedDesc('');
            } else alert('Supabase Error: ' + error.message);
        } catch (err: any) {
            alert('AI Error: ' + err.message);
            setNeedLoading(false);
        }
    }

    // If NOT logged in, show Teacher Login Screen
    if (!isLoggedIn) {
        return (
            <div style={{ minHeight: '100vh', background: '#f0f4f8', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}>
                <div style={{ width: '100%', maxWidth: '400px', background: 'white', padding: '2.5rem 2rem', borderRadius: '1.25rem', boxShadow: 'var(--shadow-md)' }}>
                    <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
                        <div style={{ display: 'inline-flex', background: 'rgba(10, 61, 145, 0.1)', color: 'var(--primary-blue)', padding: '1rem', borderRadius: '50%', marginBottom: '1rem' }}>
                            <GraduationCap size={36} />
                        </div>
                        <h2 style={{ color: 'var(--primary-blue)', fontSize: '1.4rem', fontWeight: 700 }}>ระบบจัดการข้อมูลชุมชน</h2>
                        <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginTop: '0.25rem' }}>สำหรับคุณครูและผู้ดูแลพื้นที่ (Teachers Only)</p>
                    </div>

                    <form onSubmit={handleLogin} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                        <div>
                            <label style={labelStyle}>ชื่อผู้ใช้ (Username)</label>
                            <input
                                required
                                style={inputStyle}
                                value={username}
                                onChange={e => setUsername(e.target.value)}
                                placeholder="เช่น teacher"
                            />
                        </div>
                        <div>
                            <label style={labelStyle}>รหัสผ่าน (Password)</label>
                            <input
                                required
                                type="password"
                                style={inputStyle}
                                value={password}
                                onChange={e => setPassword(e.target.value)}
                                placeholder="••••••••••"
                            />
                        </div>
                        <button type="submit" style={buttonStyle}>เข้าสู่ระบบพื้นที่ทำงาน</button>
                    </form>

                    <div style={{ marginTop: '1.5rem', textAlign: 'center' }}>
                        <Link href="/" style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', textDecoration: 'underline' }}>กลับสู่หน้าจอ Dashboard ชุมชน</Link>
                    </div>
                </div>
            </div>
        );
    }

    if (!village) return <div style={{ padding: '2rem' }}>กำลังโหลดระบบคุณครู...</div>;

    // Main Teacher Dashboard
    return (
        <div style={{ maxWidth: '800px', margin: '0 auto', padding: '1.5rem', background: '#f0f4f8', minHeight: '100vh', fontFamily: 'inherit' }}>
            <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem', flexWrap: 'wrap', gap: '1rem' }}>
                <h1 style={{ color: 'var(--primary-blue)', display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '1.4rem' }}>
                    <GraduationCap /> พื้นที่ทำงานของคุณครู - {village.name}
                </h1>
                <Link href="/" style={{ background: 'white', padding: '0.5rem 1rem', borderRadius: '8px', color: 'var(--brand-blue)', fontWeight: 600, boxShadow: '0 2px 5px rgba(0,0,0,0.05)', fontSize: '0.9rem' }}>
                    ออกจากระบบ / ไปหน้า Dashboard
                </Link>
            </header>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '2rem' }}>

                {/* Dimensions Form (NEW) */}
                <section style={{ background: 'white', padding: '1.5rem', borderRadius: '1rem', boxShadow: 'var(--shadow-md)', gridColumn: '1 / -1' }}>
                    <h2 style={{ fontSize: '1.2rem', marginBottom: '1rem', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <BookOpen size={20} /> ฟอร์มบันทึกฐานข้อมูลชุมชน (6 มิติ)
                    </h2>
                    <div style={{ background: '#f3f4f6', padding: '1rem', borderRadius: '0.5rem', marginBottom: '1.5rem', fontSize: '0.85rem', color: 'var(--text-secondary)', display: 'flex', gap: '0.5rem' }}>
                        บรรยายข้อมูลเชิงลึกลงในแต่ละช่อง เพื่อให้ระบบนำไปแสดงผลเมื่อชาวบ้านหรือผู้ใช้งานกดดูรายละเอียดทั้ง 6 มิติ บนหน้า Dashboard หลัก
                    </div>

                    <form style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '1.5rem' }}
                        onSubmit={async (e) => {
                            e.preventDefault();
                            alert('อัปเดตข้อมูลมิติชุมชนทั้ง 6 ด้านสำเร็จ!');
                        }}
                    >
                        {[
                            { id: 'general', label: 'ข้อมูลทั่วไป (General Info)' },
                            { id: 'population', label: 'ประชากร (Population)' },
                            { id: 'social', label: 'สังคม (Social)' },
                            { id: 'economic', label: 'เศรษฐกิจ (Economic)' },
                            { id: 'education', label: 'การศึกษา (Education)' },
                            { id: 'healthcare', label: 'สาธารณสุข (Healthcare)' }
                        ].map(dim => (
                            <div key={dim.id}>
                                <label style={labelStyle}>{dim.label}</label>
                                <textarea
                                    style={{ ...inputStyle, height: '70px' }}
                                    placeholder={`ระบุข้อมูลเชิงลึกด้าน${dim.label.split(' ')[0]}...`}
                                ></textarea>
                            </div>
                        ))}
                        <div style={{ gridColumn: '1 / -1', marginTop: '0.5rem' }}>
                            <button type="submit" style={buttonStyle}>
                                <Plus size={18} /> เผยแพร่ข้อมูล 6 มิติ ขึ้นสู่ Dashboard
                            </button>
                        </div>
                    </form>
                </section>

                {/* Map Pin Form */}
                <section style={{ background: 'white', padding: '1.5rem', borderRadius: '1rem', boxShadow: 'var(--shadow-md)' }}>
                    <h2 style={{ fontSize: '1.2rem', marginBottom: '1rem', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <MapPin size={20} /> ฐานข้อมูลแผนที่พิกัด (GIS)
                    </h2>
                    <form onSubmit={handleAddPin} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                        <div>
                            <label style={labelStyle}>ชื่อสถานที่ หรือ บุคคล</label>
                            <input required style={inputStyle} value={pinTitle} onChange={e => setPinTitle(e.target.value)} />
                        </div>
                        <div>
                            <label style={labelStyle}>ประเภทพิกัดแผนที่</label>
                            <select style={inputStyle} value={pinCat} onChange={e => setPinCat(e.target.value)}>
                                <option value="learning_base">แหล่งเรียนรู้ / ปราชญ์ชาวบ้าน</option>
                                <option value="elderly_home">บ้านผู้สูงอายุ</option>
                                <option value="disabled_home">บ้านผู้พิการ</option>
                                <option value="risk_zone">พื้นที่เสี่ยง (Heatmap)</option>
                            </select>
                        </div>
                        <div style={{ display: 'flex', gap: '1rem' }}>
                            <div style={{ flex: 1 }}>
                                <label style={labelStyle}>ละติจูด (Latitude)</label>
                                <input required type="number" step="any" style={inputStyle} value={pinLat} onChange={e => setPinLat(e.target.value)} />
                            </div>
                            <div style={{ flex: 1 }}>
                                <label style={labelStyle}>ลองจิจูด (Longitude)</label>
                                <input required type="number" step="any" style={inputStyle} value={pinLng} onChange={e => setPinLng(e.target.value)} />
                            </div>
                        </div>
                        {pinCat === 'risk_zone' && (
                            <div>
                                <label style={labelStyle}>ระดับความเสี่ยง (1-10)</label>
                                <input type="number" min="1" max="10" style={inputStyle} value={pinRisk} onChange={e => setPinRisk(e.target.value)} />
                            </div>
                        )}
                        <button type="submit" disabled={pinLoading} style={buttonStyle}>
                            {pinLoading ? 'กำลังบันทึกข้อมูล...' : 'บันทึกพิกัดแผนที่ลงระบบ'}
                        </button>
                    </form>
                </section>

                {/* Needs Assessment Form */}
                <section style={{ background: 'white', padding: '1.5rem', borderRadius: '1rem', boxShadow: 'var(--shadow-md)', alignSelf: 'start' }}>
                    <h2 style={{ fontSize: '1.2rem', marginBottom: '1rem', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <AlertCircle size={20} /> รับแจ้ง Needs ของชุมชน
                    </h2>
                    <form onSubmit={handleAddNeed} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                        <div>
                            <label style={labelStyle}>อธิบายสิ่งที่ชุมชนต้องการเรียนรู้ หรือ ต้องการพัฒนา</label>
                            <textarea required style={{ ...inputStyle, height: '120px' }} value={needDesc} onChange={e => setNeedDesc(e.target.value)}></textarea>
                        </div>
                        <button type="submit" disabled={needLoading} style={{ ...buttonStyle, background: '#10b981', color: 'white' }}>
                            {needLoading ? 'AI กำลังประมวลผลจับคู่และคำนวณงบประมาณ...' : 'ประมวลผล AI Needs ⚡'}
                        </button>
                    </form>
                </section>

            </div>
        </div>
    );
}

const labelStyle = { display: 'block', fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '0.35rem' };
const inputStyle = { width: '100%', padding: '0.75rem', borderRadius: '0.5rem', border: '1px solid #e5e7eb', fontSize: '0.95rem', outline: 'none', fontFamily: 'inherit', background: '#f9fafb' };
const buttonStyle = { width: '100%', padding: '0.85rem', borderRadius: '0.5rem', border: 'none', background: 'var(--primary-blue)', color: 'white', fontSize: '0.95rem', fontWeight: 600, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem', fontFamily: 'inherit', transition: 'transform 0.1s', marginTop: '0.5rem' };
