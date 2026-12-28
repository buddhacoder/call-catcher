import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { db } from "@/lib/db";
import twilio from "twilio";
import { env } from "@/lib/env";
import { logger } from "@/lib/logger";

export async function POST(req: NextRequest) {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Verify subscription status before allowing purchase
    const dbUser = await db.user.findUnique({
      where: { id: user.id },
      select: { subscriptionStatus: true, businesses: { select: { id: true } } }
    });

    if (dbUser?.subscriptionStatus !== "active") {
      return NextResponse.json({ error: "Active Pro subscription required." }, { status: 403 });
    }

    if (dbUser.businesses.length > 0) {
      return NextResponse.json({ error: "AI Receptionist already provisioned." }, { status: 400 });
    }

    const { businessName, areaCode } = await req.json();

    if (!businessName || !areaCode || !/^[0-9]{3}$/.test(areaCode)) {
      return NextResponse.json({ error: "Valid Business Name and 3-digit Area Code are required." }, { status: 400 });
    }

    let provisionedNumber = "";
    const appUrl = env.NEXT_PUBLIC_APP_URL.replace(/\/$/, "");
    const voiceUrl = `${appUrl}/api/twilio/incoming`;
    const smsUrl = `${appUrl}/api/twilio/sms`;

    if (env.MOCK_TWILIO) {
      logger.info("[Mock Twilio] Skipping real purchase. Generating mock local number.");
      // Generate a fake but realistic US number
      provisionedNumber = `+1${areaCode}555${Math.floor(1000 + Math.random() * 9000)}`;
      // Simulate network delay
      await new Promise(res => setTimeout(res, 1500));
    } else {
      logger.info("[Twilio] Initializing real phone number purchase pipeline...");
      const client = twilio(env.TWILIO_ACCOUNT_SID, env.TWILIO_AUTH_TOKEN);
      
      const availableNumbers = await client.availablePhoneNumbers('US').local.list({
        areaCode: parseInt(areaCode, 10),
        limit: 1
      });

      if (!availableNumbers || availableNumbers.length === 0) {
        return NextResponse.json({ error: `No available numbers found for area code ${areaCode}. Try another local code.` }, { status: 404 });
      }

      const targetNumber = availableNumbers[0].phoneNumber;

      const purchased = await client.incomingPhoneNumbers.create({
        phoneNumber: targetNumber,
        voiceUrl: voiceUrl,
        smsUrl: smsUrl,
        statusCallback: `${appUrl}/api/twilio/call-status?voicemail=1`,
        statusCallbackMethod: "POST",
        voiceMethod: "POST",
        smsMethod: "POST"
      });

      provisionedNumber = purchased.phoneNumber;
      logger.info(`[Twilio] Successfully purchased and configured number: ${provisionedNumber}`);
    }

    // Build the business profile with default optimized settings
    await db.business.create({
      data: {
        userId: user.id,
        name: businessName.trim(),
        phoneNumber: provisionedNumber,
        settings: {
          create: {
            timezone: "America/New_York",
            autoResponseEnabled: true,
            bookingBufferMinutes: 60,
            emergencyEscalationEnabled: true,
            missedCallSmsTemplate: "Hi from {{businessName}}! We just missed your call. How can we help you today? Reply to book an appointment.",
          }
        }
      }
    });

    return NextResponse.json({ success: true, phoneNumber: provisionedNumber });

  } catch (error: any) {
    logger.error("Failed to provision AI Receptionist:", error);
    return NextResponse.json({ error: error.message || "Internal server error during provisioning." }, { status: 500 });
  }
}
