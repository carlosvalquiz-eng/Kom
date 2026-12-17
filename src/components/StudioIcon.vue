<script setup lang="ts">
defineProps<{
  name: string;
}>();
</script>

<template>
  <!-- Adobe Photoshop -->
  <svg v-if="name === 'studio:ps'" viewBox="0 0 40 40" class="w-full h-full">
    <rect x="2" y="2" width="36" height="36" rx="8" fill="#001E36" stroke="#31A8FF" stroke-width="2" />
    <text x="20" y="25.5" text-anchor="middle" fill="#31A8FF" font-size="16" font-weight="800" font-family="Montserrat, sans-serif">Ps</text>
  </svg>

  <!-- Adobe Premiere Pro -->
  <svg v-else-if="name === 'studio:pr'" viewBox="0 0 40 40" class="w-full h-full">
    <rect x="2" y="2" width="36" height="36" rx="8" fill="#00005B" stroke="#9999FF" stroke-width="2" />
    <text x="20" y="25.5" text-anchor="middle" fill="#9999FF" font-size="16" font-weight="800" font-family="Montserrat, sans-serif">Pr</text>
  </svg>

  <!-- Adobe After Effects -->
  <svg v-else-if="name === 'studio:ae'" viewBox="0 0 40 40" class="w-full h-full">
    <rect x="2" y="2" width="36" height="36" rx="8" fill="#00005B" stroke="#9999FF" stroke-width="2" />
    <text x="20" y="25.5" text-anchor="middle" fill="#9999FF" font-size="16" font-weight="800" font-family="Montserrat, sans-serif">Ae</text>
  </svg>

  <!-- Adobe Illustrator -->
  <svg v-else-if="name === 'studio:ai'" viewBox="0 0 40 40" class="w-full h-full">
    <rect x="2" y="2" width="36" height="36" rx="8" fill="#330000" stroke="#FF9A00" stroke-width="2" />
    <text x="20" y="25.5" text-anchor="middle" fill="#FF9A00" font-size="16" font-weight="800" font-family="Montserrat, sans-serif">Ai</text>
  </svg>

  <!-- Adobe Lightroom -->
  <svg v-else-if="name === 'studio:lr'" viewBox="0 0 40 40" class="w-full h-full">
    <rect x="2" y="2" width="36" height="36" rx="8" fill="#001E36" stroke="#31A8FF" stroke-width="2" />
    <text x="20" y="25.5" text-anchor="middle" fill="#31A8FF" font-size="16" font-weight="800" font-family="Montserrat, sans-serif">Lr</text>
  </svg>

  <!-- OBS Studio -->
  <svg v-else-if="name === 'studio:obs'" viewBox="0 0 40 40" class="w-full h-full">
    <circle cx="20" cy="20" r="17" fill="#18181b" stroke="#e4e4e7" stroke-width="2" />
    <circle cx="20" cy="13.5" r="4.5" fill="#e4e4e7" />
    <circle cx="14.5" cy="23.5" r="4.5" fill="#e4e4e7" />
    <circle cx="25.5" cy="23.5" r="4.5" fill="#e4e4e7" />
  </svg>

  <!-- Spotify -->
  <svg v-else-if="name === 'studio:spotify'" viewBox="0 0 40 40" class="w-full h-full">
    <circle cx="20" cy="20" r="17" fill="#1DB954" />
    <path d="M12 16 Q20 13 28 16.5" fill="none" stroke="#090a0d" stroke-width="2.6" stroke-linecap="round" />
    <path d="M13.5 21 Q20 18.5 26.5 21.5" fill="none" stroke="#090a0d" stroke-width="2.3" stroke-linecap="round" />
    <path d="M15 25.5 Q20 23.8 25 26" fill="none" stroke="#090a0d" stroke-width="2" stroke-linecap="round" />
  </svg>

  <!-- Discord -->
  <svg v-else-if="name === 'studio:discord'" viewBox="0 0 40 40" class="w-full h-full">
    <rect x="2" y="2" width="36" height="36" rx="10" fill="#5865F2" />
    <path d="M12 15 C16 13 24 13 28 15 L30 25 C27 27 24 27.5 24 27.5 L22.5 25 C21 25.4 19 25.4 17.5 25 L16 27.5 C16 27.5 13 27 10 25 Z" fill="#ffffff" />
    <circle cx="16.5" cy="20.5" r="2" fill="#5865F2" />
    <circle cx="23.5" cy="20.5" r="2" fill="#5865F2" />
  </svg>

  <!-- YouTube -->
  <svg v-else-if="name === 'studio:youtube'" viewBox="0 0 40 40" class="w-full h-full">
    <rect x="2" y="7" width="36" height="26" rx="7" fill="#FF0000" />
    <polygon points="17,14 28,20 17,26" fill="#ffffff" />
  </svg>

  <!-- Chrome -->
  <svg v-else-if="name === 'studio:chrome'" viewBox="0 0 40 40" class="w-full h-full">
    <circle cx="20" cy="20" r="16" fill="#1e293b" stroke="#60a5fa" stroke-width="2.5" />
    <circle cx="20" cy="20" r="7" fill="#3b82f6" stroke="#ffffff" stroke-width="2.5" />
  </svg>

  <!-- VS Code -->
  <svg v-else-if="name === 'studio:vscode'" viewBox="0 0 40 40" class="w-full h-full">
    <rect x="2" y="2" width="36" height="36" rx="8" fill="#0B192C" stroke="#007ACC" stroke-width="2" />
    <path d="M27 9 L32 12 V28 L27 31 L14 20 Z M10 15 L14 20 L10 25" fill="none" stroke="#38BDF8" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round" />
  </svg>

  <!-- Terminal -->
  <svg v-else-if="name === 'studio:terminal'" viewBox="0 0 40 40" class="w-full h-full">
    <rect x="2" y="4" width="36" height="32" rx="7" fill="#18181b" stroke="#a1a1aa" stroke-width="2" />
    <path d="M11 15 L17 20 L11 25 M20 25 H28" fill="none" stroke="#4ade80" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" />
  </svg>
</template>
