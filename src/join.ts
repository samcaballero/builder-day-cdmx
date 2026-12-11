import './style.css'
import { supabase } from './supabase'

const status = document.getElementById('status')!
supabase.auth.getSession().then(() => {
  status.textContent = 'Conectado. Mira la pantalla grande.'
})
