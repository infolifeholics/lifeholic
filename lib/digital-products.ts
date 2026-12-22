import crypto from 'crypto';

export const MANIFESTATION_BLUEPRINT_ID = 'the-manifestation-blueprint';
export const MANIFESTATION_BLUEPRINT_SLUG = 'the-manifestation-blueprint-release-realign-create';
export const MANIFESTATION_BLUEPRINT_NAME = 'THE MANIFESTATION BLUEPRINT – RELEASE. REALIGN. CREATE.';
export const MANIFESTATION_BLUEPRINT_PRICE_INR = 700;
export const MANIFESTATION_BLUEPRINT_COVER = '/images/products/manifestation-blueprint-cover.png';
export const MANIFESTATION_BLUEPRINT_PDF_PATH = 'private/pdf/Vision Board Guide.pdf';
export const MANIFESTATION_BLUEPRINT_BUNDLE_PRICE_INR = 1500;
export const MANIFESTATION_BLUEPRINT_CRYSTAL_SLUGS = [
  'crystalforclarityandprotection',
  'selenite-crystal-rod',
];

export const MANIFESTATION_BLUEPRINT_DESCRIPTION = `WHAT IF YOU DON’T NEED TO MANIFEST MORE, BUT FIRST NEED TO RELEASE MORE?

Before creating the life you desire in 2027, make space for it!

Introducing THE MANIFESTATION BLUEPRINT – RELEASE. REALIGN. CREATE.

A guided manifestation experience designed to help you release what no longer serves you, reconnect with your true intentions and consciously create the life you desire.

WHY DO MANIFESTATIONS SOMETIMES NOT COME THROUGH?

* Lack of clarity about what you truly want.
* Emotional baggage and unresolved experiences from the past.
* Limiting beliefs, fears and self-doubt.
* Repeating the same patterns and cycles.
* Conflicting thoughts, feelings and intentions.
* Lack of consistency and aligned action.

YOUR THREE-STEP MANIFESTATION JOURNEY

1. RELEASE – Let go of 2026

* Identify and release emotional baggage.
* Let go of old patterns, fears and limiting beliefs.
* Reflect on what you don’t wish to carry into 2027.

2. REALIGN – Reconnect with yourself

* Gain clarity about your true desires.
* Align your thoughts, feelings and intentions.
* Identify the version of yourself you wish to become.

3. CREATE – Design your 2027

* Set clear intentions and goals.
* Visualise your desired reality.
* Create your personalised vision board.
* Take aligned action towards your dreams.

WHAT’S INCLUDED IN THE ONLINE KIT?

* A guided manifestation process covering Release, Realign and Create.
* Different varieties of pictures across various life areas to choose from.
* Ready-to-use digital vision board templates.
* The flexibility to design your vision board digitally.
* Create and save your board on your phone, laptop or iPad.
* Keep your vision board as your wallpaper or screen saver so your intentions remain visible.

No physical materials, printing or cutting required. Create your entire vision board online, at your own pace, from the comfort of your home!

OPTIONAL: ENERGISED CRYSTAL ADD-ONS 💎

Enhance your manifestation experience with two specially energised crystals:

Energised Clear Quartz – Clarity & Intention
Traditionally associated with clarity, focus and amplifying intentions.

Energised Black Tourmaline – Protection & Grounding
Traditionally associated with energetic protection, grounding and helping you stay centred and focused on your journey.

YOUR INVESTMENT

Option 1: Online Manifestation Kit

₹700

Includes the complete guided process, picture collection and digital templates.

Option 2: Complete Kit + Energised Crystals

Particulars	Price
Online Manifestation Kit	₹700
Both energised crystals	₹1,000 ₹800
Total	₹1,500

Courier charges extra.

YOUR 2027 DESERVES A FRESH START.

Don’t carry the same energy, patterns and limitations into another year.

Release what was. Realign with who you are. Create what you desire.

RELEASE. REALIGN. CREATE. ✨`;

export const MANIFESTATION_BLUEPRINT_EMAIL_SUBJECT =
  '✨ WELCOME TO YOUR NEW MANIFESTATION JOURNEY! ✨ – THE MANIFESTATION BLUEPRINT';

export const MANIFESTATION_BLUEPRINT_EMAIL_BODY = `✨ WELCOME TO YOUR NEW MANIFESTATION JOURNEY! ✨

Thank you for choosing THE MANIFESTATION BLUEPRINT – RELEASE. REALIGN. CREATE.

This is your invitation to pause, reflect, release what no longer serves you and consciously create the 2027 you desire.

Your vision board journey begins here!

🌸 YOUR KIT INCLUDES

1. THE MANIFESTATION GUIDE
Your step-by-step guide through the three phases:

* RELEASE – Let go of what you don’t wish to carry forward from 2026.
* REALIGN – Connect with your true desires and intentions.
* CREATE – Visualise and design your 2027.

2. VISION BOARD PICTURE COLLECTION
Explore different varieties of pictures across different areas of life. Choose the ones that resonate with your dreams and desires.

3. DIGITAL VISION BOARD TEMPLATES
Ready-to-use templates to help you create your personalised vision board.

4. CREATE YOUR VISION BOARD
Click on the link below to access the templates and start creating your vision board digitally.

🔗 Your Vision Board Link:
https://canva.link/8d39c45tx9n1ghf

You can create your board on your phone, laptop or iPad and even save it as your wallpaper or screensaver!

✨ BEFORE YOU BEGIN

A few things to keep in mind:

* Find a quiet, comfortable space where you won’t be disturbed.
* Give yourself enough time. Don’t rush through the process.
* Keep an open mind and allow yourself to reflect honestly.
* If you have purchased the crystals, keep your Energised Clear Quartz and Black Tourmaline with you during the process.
* Follow the instructions and exercises provided in your manifestation guide.

IMPORTANT: Everything you need to understand the process, work through the exercises and create your vision board is explained in the guide. Please go through it before beginning.

A LITTLE REMINDER ❤️

Don’t create a vision board based on what others expect from you.

Create one that reflects what YOU truly desire.

There is no right or wrong way to dream. Allow yourself to think beyond your current circumstances and possibilities.

Release the past. Realign with yourself. Create your future.

Here’s wishing you a beautiful, intentional and abundant 2027!

With love,
✨ THE LIFEHOLICS & MYNDFEAST`;

function getTokenSecret(): string {
  return (
    process.env.DOWNLOAD_TOKEN_SECRET ||
    process.env.RAZORPAY_KEY_SECRET ||
    process.env.FIREBASE_PRIVATE_KEY ||
    'lifeholics_digital_download_secret_fallback'
  );
}

export interface DigitalDownloadPayload {
  orderId: string;
  productId: string;
  email: string;
  exp: number;
}

export function generateDigitalDownloadToken(
  orderId: string,
  productId: string,
  email: string,
  ttlMs = 7 * 24 * 60 * 60 * 1000
): string {
  const payload: DigitalDownloadPayload = {
    orderId,
    productId,
    email,
    exp: Date.now() + ttlMs,
  };
  const encoded = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = crypto
    .createHmac('sha256', getTokenSecret())
    .update(encoded)
    .digest('base64url');
  return `${encoded}.${sig}`;
}

export function verifyDigitalDownloadToken(token: string): DigitalDownloadPayload | null {
  try {
    const [encoded, sig] = token.split('.');
    if (!encoded || !sig) return null;
    const expectedSig = crypto
      .createHmac('sha256', getTokenSecret())
      .update(encoded)
      .digest('base64url');
    const sigBuf = Buffer.from(sig);
    const expectedBuf = Buffer.from(expectedSig);
    if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
      return null;
    }
    const payload = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as DigitalDownloadPayload;
    if (!payload.orderId || !payload.productId || !payload.exp || Date.now() > payload.exp) {
      return null;
    }
    return payload;
  } catch {
    return null;
  }
}
