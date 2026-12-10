import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// base './' → GitHub Pages ပေါ်မှာ repo path ဘာပဲဖြစ်ဖြစ် အလုပ်လုပ်ပါတယ်
export default defineConfig({ base: './', plugins: [react()] })
