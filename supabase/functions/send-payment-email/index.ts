import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'

// This function handles CORS preflight requests
const handleCors = () => new Response('ok', {
  headers: {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'POST',
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  }
});

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return handleCors();
  }

  try {
    const { from_name, from_phone, attachment } = await req.json();

    // Prepare the data for the EmailJS REST API
    const emailjsData = {
      service_id: Deno.env.get('EMAILJS_SERVICE_ID'),
      template_id: Deno.env.get('EMAILJS_TEMPLATE_ID'),
      user_id: Deno.env.get('EMAILJS_PUBLIC_KEY'), // This is their name for the Public Key
      private_key: Deno.env.get('EMAILJS_PRIVATE_KEY'),
      template_params: {
        from_name,
        from_phone,
        to_email: '03318325446sm@gmail.com',
        message: `Payment proof from ${from_name} (${from_phone}).`,
        attachment,
      },
    };

    // Call the EmailJS REST API
    const response = await fetch('https://api.emailjs.com/api/v1.0/email/send', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(emailjsData),
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`EmailJS API Error: ${errorText}`);
    }

    return new Response(JSON.stringify({ message: 'Email sent successfully' }), {
      headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' },
      status: 200,
    });

  } catch (error) {
    return new Response(JSON.stringify({ error: error.message }), {
      headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' },
      status: 500,
    });
  }
});