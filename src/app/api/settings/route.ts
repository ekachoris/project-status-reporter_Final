import { NextRequest, NextResponse } from 'next/server';
import { getDatabase } from '@/lib/db';
import { Settings } from '@/lib/entities/Settings';

export async function GET() {
  try {
    const db = await getDatabase();
    const settingsRepository = db.getRepository(Settings);

    const settings = await settingsRepository.find();

    const settingsMap: Record<string, string> = {};
    settings.forEach((s) => {
      settingsMap[s.key] = s.value;
    });

    return NextResponse.json(settingsMap);
  } catch (error) {
    console.error('Error fetching settings:', error);
    return NextResponse.json(
      { error: 'Failed to fetch settings' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    const db = await getDatabase();
    const settingsRepository = db.getRepository(Settings);

    for (const [key, value] of Object.entries(body)) {
      let setting = await settingsRepository.findOne({
        where: { key },
      });

      if (setting) {
        setting.value = value as string;
        await settingsRepository.save(setting);
      } else {
        const newSetting = settingsRepository.create({
          key,
          value: value as string,
        });
        await settingsRepository.save(newSetting);
      }
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error updating settings:', error);
    return NextResponse.json(
      { error: 'Failed to update settings' },
      { status: 500 }
    );
  }
}
