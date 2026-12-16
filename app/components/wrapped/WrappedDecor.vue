<template>
  <div class="wrapped-decor" aria-hidden="true">
    <span
      v-for="(piece, index) in pieces"
      :key="index"
      class="w-piece"
      :class="{ 'w-tri': piece.kind === 'tri' }"
      :style="{
        left: `${piece.left}px`,
        top: `${piece.top}px`,
        width: `${piece.width}px`,
        height: `${piece.height}px`,
        opacity: piece.opacity,
        background: piece.kind === 'frame' ? 'transparent' : colors[piece.color],
        border: piece.kind === 'frame' ? `${piece.border}px solid ${colors[piece.color]}` : undefined,
      }"
    />
  </div>
</template>

<script setup lang="ts">
import type { WrappedDecorPiece } from '~/app/utils/wrapped'

defineProps<{ pieces: WrappedDecorPiece[], colors: { fg: string, accent: string } }>()
</script>

<style scoped>
.wrapped-decor { position: absolute; inset: 0; overflow: hidden; pointer-events: none; }
.w-piece { position: absolute; display: block; box-sizing: border-box; }
.w-tri { clip-path: polygon(0 0, 100% 50%, 0 100%); }
</style>
