import { NextResponse } from 'next/server';
import { GoogleGenerativeAI } from '@google/generative-ai';

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || '');

export async function POST(req: Request) {
    try {
        const { needDescription } = await req.json();

        const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });
        const prompt = `
      คุณคือผู้เชี่ยวชาญด้านการพัฒนาชุมชนและวิศวกรข้อมูล AI Skill Matching
      ชาวบ้านในหมู่บ้านมีความต้องการ/ปัญหาดังนี้: "${needDescription}"
      
      ให้คุณวิเคราะห์ความต้องการนี้ แล้วคิดค้น "ชื่อคุณครู หรือวิทยากรที่เหมาะสมตามสาขาวิชาเพื่อมาสอนเรื่องนี้ (พร้อมระบุหน่วยงานหรือความเชี่ยวชาญในวงเล็บ)"
      และ "ประเมินตัวเลขงบประมาณโครงการที่เหมาะสม (เป็นตัวเลขจำนวนเต็ม ไม่มีเครื่องหมายคอมมา ไม่มีหน่วย)"

      สำคัญมาก: ให้ตอบกลับเป็น JSON Format เนื้อเปล่าๆ ไม่ต้องมีบล็อคโค้ด \`\`\`json หรือคำอธิบายเพิ่มเติมใดๆ ทั้งสิ้น ดังรูปแบบด้านล่าง:
      {
        "teacher": "ชื่อคุณครู และ(ความเชี่ยวชาญ/สังกัด)",
        "budget": 25000
      }
    `;

        const result = await model.generateContent(prompt);
        let text = result.response.text().trim();

        // Fallback parser loop to clean up potential markdown wrapping
        if (text.startsWith('\`\`\`json')) {
            text = text.substring(7);
        }
        if (text.startsWith('\`\`\`')) {
            text = text.substring(3);
        }
        if (text.endsWith('\`\`\`')) {
            text = text.substring(0, text.length - 3);
        }
        text = text.trim();

        const data = JSON.parse(text);

        return NextResponse.json({
            teacher: data.teacher || "นักพัฒนาชุมชน (ส่วนกลาง)",
            budget: data.budget || 10000
        });
    } catch (error: any) {
        console.error("Gemini Error:", error);
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}
