
const { createClient } = require("@supabase/supabase-js");

let supabase = null;

function obtenerSupabase() {
  if (supabase) {
    return supabase;
  }

  const supabaseUrl = process.env.SUPABASE_URL;
  const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !supabaseKey) {
    throw new Error(
      "Faltan SUPABASE_URL o SUPABASE_SERVICE_ROLE_KEY en el archivo .env del backend."
    );
  }

  supabase = createClient(supabaseUrl, supabaseKey);

  return supabase;
}

module.exports = { obtenerSupabase };
