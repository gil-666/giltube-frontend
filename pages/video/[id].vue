<template>
  <div v-if="videoNotFound" class="flex min-h-screen items-center justify-center bg-zinc-950 px-4 text-white">
    <div class="w-full max-w-lg rounded-2xl border border-zinc-800 bg-zinc-950 p-8 text-center shadow-2xl shadow-black/50">
      <p class="text-sm font-bold uppercase tracking-[0.24em] text-red-300">{{ t('video.notFoundKicker') }}</p>
      <template v-if="moderationUnavailableReason === 'removed'">
        <h1 class="mt-3 text-3xl font-black">{{ t('moderation.watch.removedTitle') }}</h1>
        <p class="mt-3 text-sm leading-6 text-zinc-400">{{ t('moderation.watch.removedBody') }}</p>
      </template>
      <template v-else-if="moderationUnavailableReason === 'under_review'">
        <h1 class="mt-3 text-3xl font-black">{{ t('moderation.watch.reviewTitle') }}</h1>
        <p class="mt-3 text-sm leading-6 text-zinc-400">{{ t('moderation.watch.reviewBody') }}</p>
      </template>
      <template v-else>
        <h1 class="mt-3 text-3xl font-black">{{ t('video.notFoundTitle') }}</h1>
        <p class="mt-3 text-sm leading-6 text-zinc-400">{{ t('video.notFoundBody') }}</p>
      </template>
      <div class="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-center">
        <NuxtLink :to="localePath('/')" class="rounded-lg bg-primary-600 px-5 py-3 text-sm font-bold text-on-primary transition hover:bg-primary-500">
          {{ t('video.goBackHome') }}
        </NuxtLink>
        <NuxtLink :to="localePath('/search')" class="rounded-lg bg-zinc-800 px-5 py-3 text-sm font-semibold text-zinc-100 transition hover:bg-zinc-700">
          {{ t('video.searchVideos') }}
        </NuxtLink>
      </div>
    </div>
  </div>

  <div
    v-else
    class="mx-auto flex min-h-screen w-full max-w-[112rem] flex-col gap-5 bg-zinc-950 p-3 text-white sm:p-4 lg:flex-row lg:gap-6 lg:px-6 lg:py-5"
    :class="{ 'mobile-watch-layout': isMobileWatchDevice }"
  >
    
    <!-- Left: Video Player and Info -->
    <div class="flex-1 min-w-0">
      <!-- Video Player -->
      <div class="watch-player-shell relative w-full">
        <!-- GilFlix and Music play only for registered users. -->
        <div v-if="playbackNeedsAccount" class="watch-sign-in-gate gt-media">
          <img v-if="video?.thumbnail_url" v-bind="responsiveImage(resolveMediaUrl(video.thumbnail_url), '(min-width: 1024px) 70vw, 100vw')" alt="" class="watch-sign-in-image" decoding="async" />
          <div class="watch-sign-in-fade" />
          <div v-if="!accountCheckDone" class="relative h-8 w-8 animate-spin rounded-full border-2 border-white/20 border-t-white/80" />
          <div v-else class="watch-sign-in-copy">
            <p class="text-xs font-bold uppercase tracking-[0.2em] text-primary-300">{{ t('signInGate.kicker') }}</p>
            <h2 class="mt-2 text-2xl font-black sm:text-3xl">{{ t('signInGate.videoTitle') }}</h2>
            <p class="mt-2 text-sm leading-6 text-zinc-300">{{ t('signInGate.videoBody') }}</p>
            <NuxtLink :to="signInLink" class="mt-5 inline-flex rounded-lg bg-white px-6 py-3 text-sm font-bold text-zinc-950 transition hover:bg-zinc-200">
              {{ t('signInGate.signIn') }}
            </NuxtLink>
          </div>
        </div>
        <GilAdsVideoPlayer
          v-else
          ref="videoPlayerRef"
          :src="videoSrc"
          :status="video?.status"
          :video-id="id"
          :channel-id="video?.channel?.id"
          :episode-label="currentEpisodeLabel"
          :intro-start-seconds="currentSeriesEpisode?.intro_start_seconds || 0"
          :intro-end-seconds="currentSeriesEpisode?.intro_end_seconds || 0"
          :has-next-episode="hasNextQueueVideo"
          :next-episode-label="isPlayingFromSeries ? t('watchPage.nextEpisode') : t('watchPage.nextVideo')"
          :start-time-seconds="resumeStartSeconds"
          :exact-start-time="linkedStartSeconds > 0"
          :autoplay="canAutoplayWatchVideo"
          :intro-candidate="isPlaybackIntroCandidate"
          :intro-ready="playbackIntroReady"
          :intro-suppressed="playbackIntroSuppressed"
          :clip-mode="isClipMode"
          :clip-start-seconds="clipPlaybackStart"
          :clip-end-seconds="clipPlaybackEnd"
          :content-rating="playingContentRating"
          :content-warning="playingContentWarning"
          :versions="movieVersions"
          @play="onVideoPlay"
          @progress="handleWatchProgress"
          @seeked="handleWatchSeeked"
          @ended="handleVideoEnded"
          @next-episode="skipToNextVideo(true)"
          @hdrchange="isPlayingHDR = $event"
          @versionchange="playingVersion = $event"
        />

      </div>

      <div v-if="isClipMode" ref="clipEditorRef" class="mt-3">
        <ClipEditor
          :player="videoPlayerRef"
          :default-title="clipTitlePlaceholder"
          :publishing="isPublishingClip"
          :error="clipError"
          @cancel="cancelClipMode"
          @publish="publishClip"
        />
      </div>

      <!-- Video Info -->
      <div v-if="video" class="mt-3">
        <!-- Processing Message -->
        <div v-if="video.status === 'processing'" class="mb-4 rounded-xl border border-amber-400/20 bg-amber-400/10 px-4 py-3 text-amber-100">
          <p class="font-semibold">{{ t('video.videoProcessing') }}</p>
          <p class="text-sm mt-1">{{ t('video.processingMessage') }}</p>
        </div>

        <!-- Movies and series: the title logo with the episode and details beside it. -->
        <div v-if="watchTitleLogo" class="watch-lockup">
          <h1 class="watch-lockup__logo">
            <TitleLogo :src="watchTitleLogo" :alt="watchLogoTitle">
              <span class="text-xl font-semibold leading-snug text-zinc-50 sm:text-[1.375rem]">{{ watchLogoTitle }}</span>
            </TitleLogo>
          </h1>
          <span class="watch-lockup__divider bg-white/15" aria-hidden="true" />
          <div class="watch-lockup__info">
            <p v-if="watchEpisode" class="watch-lockup__episode">
              <span class="watch-lockup__badge bg-white/10 text-zinc-200">{{ t('video.seasonEpisodeShort', { season: watchEpisode.season_number || 1, episode: watchEpisode.episode_number || 1 }) }}</span>
              <span class="watch-lockup__episode-title text-zinc-50">{{ watchEpisode.title }}</span>
            </p>
            <p class="text-sm text-zinc-400">
              {{ formatViews(video.views) }} {{ t('video.views') }} · {{ getTimeAgo(video.created_at) }}
            </p>
          </div>
        </div>
        <template v-else>
          <h1 class="text-xl font-semibold leading-snug text-zinc-50 sm:text-[1.375rem]">{{ watchDisplayTitle }}</h1>
          <p class="mt-1.5 text-sm text-zinc-400">
            {{ formatViews(video.views) }} {{ t('video.views') }} · {{ getTimeAgo(video.created_at) }}
          </p>
        </template>
        <!-- Owner-only moderation notices (warnings, reviews, music notices) -->
        <div v-if="ownerModerationBanners.length" class="mt-3 space-y-2">
          <div
            v-for="banner in ownerModerationBanners"
            :key="banner.caseId"
            class="flex flex-col gap-2 rounded-xl border px-4 py-3 text-sm sm:flex-row sm:items-center sm:justify-between"
            :class="banner.class"
            role="status"
          >
            <span>{{ banner.text }}</span>
            <NuxtLink :to="localePath(`/warnings/${banner.caseId}`)" class="shrink-0 font-semibold underline-offset-2 hover:underline">
              {{ t('moderation.watch.viewDetails') }}
            </NuxtLink>
          </div>
        </div>
        <!-- Badges Container - Horizontally Scrollable -->
        <div v-if="video.explicit || is4K || is8K || isPlayingHDR || playingVersionLabel || (video.categories && video.categories.length > 0)" class="mt-3 flex gap-1.5 overflow-x-auto pb-1">
          <!-- Explicit Content Warning Badge -->
          <div v-if="video.explicit" class="watch-chip watch-chip--warn">
            <svg class="h-3.5 w-3.5" fill="currentColor" viewBox="0 0 20 20">
              <path fill-rule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clip-rule="evenodd" />
            </svg>
            <span>{{ t('video.explicitBadge') }}</span>
          </div>
          <!-- 8K Badge -->
          <span v-if="is8K" class="watch-chip watch-chip--strong">{{ t('video.eightKBadge') }}</span>
          <!-- 4K Badge -->
          <span v-if="is4K" class="watch-chip watch-chip--strong">{{ t('video.fourKBadge') }}</span>
          <!-- HDR Badge: only while the HDR ladder is actually playing -->
          <span v-if="isPlayingHDR" class="watch-chip watch-chip--hdr">{{ t('video.hdrBadge') }}</span>
          <!-- IMAX (alternate version) badge: only while that version is playing -->
          <span v-if="playingVersionLabel" class="watch-chip watch-chip--imax">{{ playingVersionLabel }}</span>

          <!-- Category Badges -->
          <NuxtLink
            v-for="category in video.categories"
            :key="category.id"
            :to="localePath(`/category/${category.slug}`)"
            class="watch-chip watch-chip--link"
          >
            {{ category.name }}
          </NuxtLink>
        </div>
        
        <!-- Views and Date -->
        <div v-if="video.clip" class="mt-3 rounded-xl bg-white/[0.04] p-3 text-sm text-zinc-200">
          <p class="font-semibold">{{ t('video.clip.clippedBy', { name: clipAttributionName }) }}</p>
          <NuxtLink :to="originalVideoLink" class="mt-1 flex text-zinc-400 underline-offset-4 hover:text-white hover:underline">
            {{ video.clip.original_video_title ? t('video.clip.originalNamed', { title: video.clip.original_video_title }) : t('video.clip.original') }}
          </NuxtLink>
          <NuxtLink :to="originalMomentLink" class="mt-1 flex text-zinc-400 underline-offset-4 hover:text-white hover:underline">
            {{ t('video.clip.originalMoment', { start: formatClipTime(clipPlaybackStart), end: formatClipTime(clipPlaybackEnd) }) }}
          </NuxtLink>
        </div>

        <div class="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div class="flex min-w-0 items-center gap-4">
          <NuxtLink :to="localePath(`/channel/${video.channel?.id}`)" class="group flex min-w-0 items-center gap-3">
            <AvatarFallback
              :src="video.channel?.avatar_url"
              :name="video.channel?.name || 'Channel'"
              class="h-10 w-10 shrink-0 text-xs"
            />
            <div class="min-w-0">
              <div class="flex items-center gap-2">
                <p class="truncate text-[15px] font-semibold text-zinc-100 group-hover:text-white">{{ video.channel.name }}</p>
                <VerifiedBadge :verified="video.channel?.verified || false" size="md" />
              </div>
              <p v-if="channelSubscriberCount !== null" class="truncate text-xs text-zinc-400">
                {{ t(channelSubscriberCount === 1 ? 'channelPage.subscriberCountOne' : 'channelPage.subscriberCount', { count: formatViews(channelSubscriberCount) }) }}
              </p>
            </div>
          </NuxtLink>
          <SpecularButton
            v-if="showSubscribeButton"
            class="watch-subscribe-button"
            :class="{ 'is-subscribed': isSubscribedToChannel }"
            :color-var="isSubscribedToChannel ? '--gt-accent-400' : '--gt-zinc-50'"
            :tint-var="isSubscribedToChannel ? '--gt-accent-500' : '--gt-white'"
            :tint-opacity="isSubscribedToChannel ? 0.14 : 0.1"
            :disabled="channelSubscriptionBusy"
            :aria-pressed="isSubscribedToChannel"
            :title="channelSubscriptionError || undefined"
            @click="toggleChannelSubscription"
          >
            <svg v-if="isSubscribedToChannel" class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true">
              <path stroke-linecap="round" stroke-linejoin="round" d="M5 12.5l4.5 4.5L19 7.5" />
            </svg>
            {{ channelSubscriptionBusy ? t('channelPage.subscriptionWorking') : isSubscribedToChannel ? t('channelPage.subscribed') : t('channelPage.subscribe') }}
          </SpecularButton>
          </div>

          <!-- Action Buttons (Like, Share, Add to Playlist) -->
          <div class="flex shrink-0 flex-wrap gap-2 sm:justify-end">
            <button
              @click="toggleLike"
              :disabled="!isLoggedIn || isToggglingLike"
              :class="{
                'is-active': isLiked,
                'cursor-not-allowed opacity-50': !isLoggedIn || isToggglingLike
              }"
              class="watch-action-button watch-pill"
              :aria-pressed="isLiked"
              :aria-label="t('video.like')"
            >
              <svg class="h-[18px] w-[18px]" viewBox="0 0 24 24" :fill="isLiked ? 'currentColor' : 'none'" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
                <path stroke-linecap="round" stroke-linejoin="round" d="M21 8.25c0-2.49-2.1-4.5-4.69-4.5-1.94 0-3.6 1.13-4.31 2.73-.72-1.6-2.38-2.73-4.31-2.73C5.1 3.75 3 5.76 3 8.25c0 7.22 9 12 9 12s9-4.78 9-12Z" />
              </svg>
              <span>{{ likes }}</span>
            </button>

            <button
              @click="toggleDislike"
              :disabled="!isLoggedIn || isToggglingLike"
              :class="{
                'is-active': isDisliked,
                'cursor-not-allowed opacity-50': !isLoggedIn || isToggglingLike
              }"
              class="watch-action-button watch-pill"
              :aria-pressed="isDisliked"
              :aria-label="t('video.dislike')"
              :title="t('video.dislike')"
            >
              <svg class="h-[18px] w-[18px]" viewBox="0 0 24 24" :fill="isDisliked ? 'currentColor' : 'none'" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
                <path stroke-linecap="round" stroke-linejoin="round" d="M7.5 15h-3a1.5 1.5 0 0 1-1.5-1.5V5.25a1.5 1.5 0 0 1 1.5-1.5h3M7.5 15V3.75m0 11.25 3.27 5.73a1.6 1.6 0 0 0 2.98-.8V16.5h4.6a2.1 2.1 0 0 0 2.06-2.52l-1.35-6.75A2.1 2.1 0 0 0 17 5.5h-1.75L12 3.75H7.5" />
              </svg>
              <span v-if="dislikes > 0">{{ dislikes }}</span>
            </button>

            <button
              v-if="isLoggedIn && canCreateClip"
              @click="startClipMode"
              class="watch-action-button watch-pill"
              :title="t('video.clip.create')"
            >
              <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <circle cx="6" cy="6" r="3" />
                <circle cx="6" cy="18" r="3" />
                <path d="M20 4 8.12 15.88" />
                <path d="M14.47 14.48 20 20" />
                <path d="M8.12 8.12 12 12" />
              </svg>
              <span>{{ t('video.clip.button') }}</span>
            </button>

            <button
              v-if="isLoggedIn"
              @click="showAddToPlaylist = true"
              class="watch-action-button watch-pill"
              :title="t('video.addPlaylist')"
            >
              <svg class="h-[18px] w-[18px]" fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" d="M3.75 6h10.5M3.75 10.5h10.5M3.75 15h6.75M17.25 12v7.5M13.5 15.75H21" /></svg>
              <span>{{ t('playlists.addVideoButton') }}</span>
            </button>

            <button
              @click="shareVideo"
              class="watch-action-button watch-pill"
              :title="t('video.share')"
            >
              <svg xmlns="http://www.w3.org/2000/svg" class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 12v7a1 1 0 001 1h14a1 1 0 001-1v-7"/>
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M16 6l-4-4-4 4"/>
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 2v13"/>
              </svg>
              <span>{{ t('video.share') }}</span>
            </button>

            <button
              v-if="isClipVideo && (video.status === 'ready' || video.status === 'published')"
              @click="downloadCurrentVideo"
              :disabled="isDownloadingVideo"
              class="watch-action-button watch-pill disabled:cursor-not-allowed disabled:opacity-60"
              :title="t('video.download')"
            >
              <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M12 3v12" />
                <path d="m7 10 5 5 5-5" />
                <path d="M5 21h14" />
              </svg>
              <span>{{ isDownloadingVideo ? 'Preparing...' : 'Download' }}</span>
            </button>

            <SaveOfflineButton
              v-if="video.status === 'ready' || video.status === 'published'"
              :video-id="video.id"
              :title="watchDisplayTitle"
            />

            <button
              v-if="isLoggedIn && !isClipVideo"
              @click="showWatchPartyDialog = true"
              class="watch-action-button watch-pill"
              :title="t('watchParty.startButton')"
            >
              <span>{{ t('watchParty.startButton') }}</span>
            </button>

            <div v-if="hasOverflowActions" class="relative">
              <button
                type="button"
                class="watch-action-button watch-pill watch-pill--icon"
                :aria-label="t('video.moreActions')"
                @click="showVideoActionMenu = !showVideoActionMenu"
              >
                <svg class="h-5 w-5" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true"><circle cx="5" cy="12" r="1.6" /><circle cx="12" cy="12" r="1.6" /><circle cx="19" cy="12" r="1.6" /></svg>
              </button>
              <div
                v-if="showVideoActionMenu"
                class="absolute right-0 z-30 mt-2 w-64 overflow-hidden rounded-xl border border-white/[0.08] bg-zinc-900 p-1 shadow-2xl shadow-black/60"
              >
                <button
                  v-if="canSuggestIntro"
                  type="button"
                  class="block w-full rounded-lg px-3 py-2.5 text-left text-sm text-zinc-100 transition hover:bg-white/[0.06]"
                  @click="openIntroSuggestionDialog"
                >
                  {{ t('video.introSuggestion.menu') }}
                </button>
              </div>
            </div>
          </div>
        </div>

        <p v-if="downloadStatus" class="mt-2 text-sm text-blue-300">{{ downloadStatus }}</p>

        <div v-if="descriptionBlocks.length" class="watch-description mt-4 rounded-xl bg-white/[0.04] p-4 text-sm leading-6 text-zinc-300">
          <div
            class="relative space-y-3"
            :class="{
              'max-h-24 overflow-hidden': !isDescriptionExpanded && descriptionIsLong
            }"
          >
            <p
              v-for="(block, blockIndex) in descriptionBlocks"
              :key="blockIndex"
              class="whitespace-pre-wrap break-words"
            >
              <template
                v-for="(part, partIndex) in block"
                :key="`${blockIndex}-${partIndex}`"
              >
                <a
                  v-if="part.href"
                  :href="part.href"
                  target="_blank"
                  rel="noopener noreferrer nofollow"
                  class="text-blue-400 hover:text-blue-300 hover:underline"
                >
                  {{ part.text }}
                </a>
                <a
                  v-else-if="part.seconds !== undefined"
                  :href="`?t=${part.seconds}`"
                  class="watch-timestamp text-blue-400 hover:text-blue-300 hover:underline"
                  @click.prevent="seekToTimestamp(part.seconds)"
                >{{ part.text }}</a>
                <span v-else>{{ part.text }}</span>
              </template>
            </p>

            <div
              v-if="!isDescriptionExpanded && descriptionIsLong"
              class="pointer-events-none absolute inset-x-0 bottom-0 h-12 bg-gradient-to-t from-zinc-900 to-transparent"
            />
          </div>
          <button
            v-if="descriptionIsLong"
            type="button"
            class="mt-2 text-sm font-semibold text-zinc-100 transition hover:text-white"
            @click="isDescriptionExpanded = !isDescriptionExpanded"
          >
            {{ isDescriptionExpanded ? t('video.showLess') : t('video.showMore') }}
          </button>
        </div>

        <section
          v-if="currentMusicTrack"
          class="music-attribution mt-3"
          aria-labelledby="music-in-video-heading"
        >
          <h2 id="music-in-video-heading" class="music-attribution-heading">{{ t('video.musicInVideo') }}</h2>

          <div class="music-attribution-track">
            <NuxtLink
              :to="localePath(`/music/tracks/${currentMusicTrack.slug}`)"
              class="music-attribution-cover"
              :aria-label="`Open ${currentMusicTrack.title}`"
            >
              <img
                v-if="currentMusicTrack.cover_url"
                :src="imageVariantUrl(currentMusicTrack.cover_url, 'sm')"
                :srcset="imageVariantSrcset(currentMusicTrack.cover_url)"
                sizes="96px"
                :alt="`${currentMusicTrack.release_title} cover`"
              >
              <svg v-else viewBox="0 0 24 24" aria-hidden="true">
                <path d="M9 18V5l10-2v13M9 18a3 3 0 1 1-3-3h3v3Zm10-2a3 3 0 1 1-3-3h3v3Z" />
              </svg>
            </NuxtLink>

            <div class="music-attribution-details">
              <NuxtLink
                :to="localePath(`/music/tracks/${currentMusicTrack.slug}`)"
                class="music-attribution-title"
              >
                {{ currentMusicTrack.title }}
              </NuxtLink>
              <NuxtLink
                :to="localePath(`/music/artists/${currentMusicTrack.artist_slug}`)"
                class="music-attribution-link"
              >
                {{ currentMusicTrack.artist_name }}
              </NuxtLink>
              <NuxtLink
                :to="localePath(`/music/releases/${currentMusicTrack.release_slug}`)"
                class="music-attribution-link"
              >
                {{ currentMusicTrack.release_title }}
              </NuxtLink>
            </div>

            <NuxtLink
              :to="localePath(`/music/tracks/${currentMusicTrack.slug}`)"
              class="music-attribution-listen"
            >
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M8 5v14l11-7z" />
              </svg>
              <span>{{ t('video.listen') }}</span>
            </NuxtLink>
          </div>

          <div
            v-if="currentMusicTrack.release_copyright_text || currentMusicTrack.release_phonogram_text"
            class="music-attribution-copyright"
          >
            <p v-if="currentMusicTrack.release_copyright_text">
              {{ currentMusicTrack.release_copyright_text }}
            </p>
            <p v-if="currentMusicTrack.release_phonogram_text">
              {{ currentMusicTrack.release_phonogram_text }}
            </p>
          </div>
        </section>

        <!-- GilTube Music tracks detected in an upload (music notices) -->
        <section
          v-if="!currentMusicTrack && video?.music_credits?.length"
          class="music-attribution mt-3"
          aria-labelledby="music-credits-heading"
        >
          <div class="music-attribution-header">
            <h2 id="music-credits-heading" class="music-attribution-heading">
              {{ t('video.musicInVideo') }}
              <span v-if="video.music_credits.length > 1" class="music-attribution-count">{{ video.music_credits.length }}</span>
            </h2>
            <div v-if="video.music_credits.length > 1" class="music-attribution-nav">
              <button type="button" :aria-label="t('common.previous')" @click="scrollMusicCredits(-1)">
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 6l-6 6 6 6" /></svg>
              </button>
              <button type="button" :aria-label="t('common.next')" @click="scrollMusicCredits(1)">
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6" /></svg>
              </button>
            </div>
          </div>
          <div ref="musicCreditsRail" :class="{ 'music-attribution-rail': video.music_credits.length > 1 }">
          <div v-for="credit in video.music_credits" :key="credit.track_id" class="music-attribution-track">
            <NuxtLink :to="localePath(`/music/tracks/${credit.slug}`)" class="music-attribution-cover" :aria-label="credit.title">
              <img
                v-if="credit.cover_url"
                :src="imageVariantUrl(credit.cover_url, 'sm')"
                :srcset="imageVariantSrcset(credit.cover_url)"
                sizes="96px"
                :alt="`${credit.release_title} cover`"
              >
              <svg v-else viewBox="0 0 24 24" aria-hidden="true">
                <path d="M9 18V5l10-2v13M9 18a3 3 0 1 1-3-3h3v3Zm10-2a3 3 0 1 1-3-3h3v3Z" />
              </svg>
            </NuxtLink>
            <div class="music-attribution-details">
              <NuxtLink :to="localePath(`/music/tracks/${credit.slug}`)" class="music-attribution-title">{{ credit.title }}</NuxtLink>
              <NuxtLink :to="localePath(`/music/artists/${credit.artist_slug}`)" class="music-attribution-link">{{ credit.artist_name }}</NuxtLink>
              <NuxtLink :to="localePath(`/music/releases/${credit.release_slug}`)" class="music-attribution-link">{{ credit.release_title }}</NuxtLink>
            </div>
            <NuxtLink :to="localePath(`/music/tracks/${credit.slug}`)" class="music-attribution-listen">
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M8 5v14l11-7z" />
              </svg>
              <span>{{ t('video.listen') }}</span>
            </NuxtLink>
          </div>
          </div>
        </section>

        <section v-if="trailerSeries" class="watch-media-card mt-6">
          <div class="flex flex-col gap-4 sm:flex-row">
            <div class="w-24 shrink-0 overflow-hidden rounded-lg bg-zinc-800 sm:w-28">
              <img
                v-bind="responsiveImage(getTrailerSeriesPosterUrl(trailerSeries.poster_url), '128px')"
                :alt="trailerSeries.title"
                class="aspect-[2/3] h-full w-full object-cover"
              />
            </div>
            <div class="min-w-0 flex-1">
              <p class="text-xs font-medium text-zinc-400">{{ t('watchPage.seriesTrailer') }}</p>
              <h2 class="mt-1 text-lg font-semibold text-white">{{ trailerSeries.title }}</h2>
              <p class="mt-1.5 line-clamp-3 text-sm leading-6 text-zinc-400">{{ trailerSeries.synopsis }}</p>
              <NuxtLink
                v-if="trailerSeries.first_episode"
                :to="localePath(`/video/${trailerSeries.first_episode.video_id}?series_id=${trailerSeries.id}&index=0`)"
                class="watch-pill watch-pill--primary mt-4"
              >
                {{ t('watchPage.watchSeries') }}
              </NuxtLink>
            </div>
          </div>
        </section>

        <section v-if="currentSeries && currentSeriesEpisode" class="watch-media-card mt-6">
          <div class="flex flex-col gap-4 sm:flex-row">
            <div class="w-24 shrink-0 overflow-hidden rounded-lg bg-zinc-800 sm:w-28">
              <img
                v-bind="responsiveImage(getTrailerSeriesPosterUrl(currentSeries.poster_url), '128px')"
                :alt="currentSeries.title"
                class="aspect-[2/3] h-full w-full object-cover"
              />
            </div>
            <div class="min-w-0 flex-1">
              <p class="flex items-center gap-2 text-xs font-medium text-zinc-400">
                <span>{{ currentSeries.title }}</span>
                <span v-if="currentSeries.content_rating?.rating" class="watch-rating-badge">{{ currentSeries.content_rating.rating }}</span>
              </p>
              <h2 class="mt-1 text-lg font-semibold text-white">{{ currentSeriesEpisode.title }}</h2>
              <p class="mt-1.5 line-clamp-3 text-sm leading-6 text-zinc-400">{{ currentSeriesEpisode.description }}</p>
              <NuxtLink
                :to="localePath(`/gilflix/series?series_id=${currentSeries.id}`)"
                class="watch-pill watch-pill--primary mt-4"
              >
                {{ t('watchPage.viewSeries') }}
              </NuxtLink>
            </div>
          </div>
        </section>

        <section v-if="trailerMovie" class="watch-media-card mt-6">
          <div class="flex flex-col gap-4 sm:flex-row">
            <div class="w-24 shrink-0 overflow-hidden rounded-lg bg-zinc-800 sm:w-28">
              <img
                v-bind="responsiveImage(getTrailerSeriesPosterUrl(trailerMovie.poster_url || trailerMovie.backdrop_url), '128px')"
                :alt="trailerMovie.title"
                class="aspect-[2/3] h-full w-full object-cover"
              />
            </div>
            <div class="min-w-0 flex-1">
              <p class="text-xs font-medium text-zinc-400">{{ t('watchPage.movieTrailer') }}</p>
              <h2 class="mt-1 text-lg font-semibold text-white">{{ trailerMovie.title }}</h2>
              <p class="mt-1.5 line-clamp-3 text-sm leading-6 text-zinc-400">{{ trailerMovie.synopsis }}</p>
              <NuxtLink
                v-if="trailerMovie.video_id"
                :to="localePath(`/video/${trailerMovie.video_id}?movie_id=${trailerMovie.id}`)"
                class="watch-pill watch-pill--primary mt-4"
              >
                {{ t('watchPage.watchMovie') }}
              </NuxtLink>
            </div>
          </div>
        </section>

        <section v-if="currentMovie" class="watch-media-card mt-6">
          <div class="flex flex-col gap-4 sm:flex-row">
            <div class="w-24 shrink-0 overflow-hidden rounded-lg bg-zinc-800 sm:w-28">
              <img
                v-bind="responsiveImage(getTrailerSeriesPosterUrl(currentMovie.poster_url || currentMovie.backdrop_url), '128px')"
                :alt="currentMovie.title"
                class="aspect-[2/3] h-full w-full object-cover"
              />
            </div>
            <div class="min-w-0 flex-1">
              <p class="flex items-center gap-2 text-xs font-medium text-zinc-400">
                <span>{{ t('watchPage.movieLabel') }}</span>
                <span v-if="currentMovie.content_rating?.rating" class="watch-rating-badge">{{ currentMovie.content_rating.rating }}</span>
              </p>
              <h2 class="mt-1 text-lg font-semibold text-white">{{ currentMovie.title }}</h2>
              <p class="mt-1.5 line-clamp-3 text-sm leading-6 text-zinc-400">{{ currentMovie.synopsis || video?.description }}</p>
              <NuxtLink
                :to="localePath(`/gilflix/movies?movie_id=${currentMovie.id}`)"
                class="watch-pill watch-pill--primary mt-4"
              >
                {{ t('watchPage.viewMovie') }}
              </NuxtLink>
            </div>
          </div>
        </section>
      </div>

        <section v-if="clipsOfThisVideo.length" class="mt-8">
          <div class="mb-4 flex items-center justify-between gap-3">
            <h2 class="text-lg font-semibold">{{ t('video.clip.clips') }}</h2>
            <span class="text-sm text-zinc-500">{{ clipsOfThisVideo.length }}</span>
          </div>
          <div class="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            <NuxtLink v-for="clip in clipsOfThisVideo" :key="clip.id" :to="clipVideoLink(clip.id)" class="group min-w-0">
              <div class="relative aspect-video overflow-hidden rounded-xl bg-zinc-800">
                <img loading="lazy" decoding="async" v-if="clip.thumbnail_url" v-bind="responsiveImage(resolveMediaUrl(clip.thumbnail_url), '(min-width: 1024px) 16vw, (min-width: 640px) 30vw, 50vw')" :alt="clip.title" class="h-full w-full object-cover transition group-hover:opacity-80" />
                <div v-else class="flex h-full w-full items-center justify-center text-xs text-zinc-500">{{ t('video.clip.noThumbnail') }}</div>
                <span class="absolute bottom-2 right-2 rounded bg-black/80 px-1.5 py-0.5 text-[11px] font-bold text-white">{{ formatClipDuration(clip) }}</span>
              </div>
              <p class="mt-2 line-clamp-2 text-sm font-medium text-zinc-200 group-hover:text-white">{{ clip.title }}</p>
              <p class="mt-1 text-xs text-zinc-500">Clipped by {{ clip.clip?.clipped_by_channel || clip.clip?.clipped_by_username || "User" }}</p>
            </NuxtLink>
          </div>
        </section>

      <div
        v-if="showIntroSuggestionDialog"
        class="fixed inset-x-0 bottom-0 top-16 z-50 flex items-start justify-center overflow-y-auto bg-black/70 p-4 backdrop-blur-sm"
        @click.self="closeIntroSuggestionDialog"
      >
        <div class="w-full max-w-4xl rounded-2xl border border-zinc-700 bg-zinc-950 p-5 shadow-2xl shadow-black/70">
          <div class="flex items-start justify-between gap-4">
            <div>
              <p class="text-xs font-bold uppercase tracking-[0.18em] text-primary-300">{{ t('video.introSuggestion.kicker') }}</p>
              <h2 class="mt-1 text-xl font-bold text-white">{{ t('video.introSuggestion.title') }}</h2>
              <p class="mt-2 text-sm leading-6 text-zinc-400">{{ t('video.introSuggestion.body') }}</p>
            </div>
            <button type="button" class="rounded-lg px-3 py-2 text-zinc-400 transition hover:bg-zinc-800 hover:text-white" @click="closeIntroSuggestionDialog">
              ×
            </button>
          </div>

          <VideoPlayer
            ref="introSuggestionPlayerRef"
            :key="introSuggestionPlayerKey"
            :src="videoSrc"
            status="ready"
            :autoplay="false"
            :start-time-seconds="introSuggestionInitialTime"
            :exact-start-time="true"
            :progress-emit-interval-ms="100"
            :disable-fullscreen-toggle="true"
            :disable-picture-in-picture-toggle="true"
            class="intro-suggestion-player mt-5"
            @progress="handleIntroSuggestionProgress"
            @seeked="handleIntroSuggestionSeeked"
          />

          <div class="mt-5 rounded-2xl border border-zinc-800 bg-black/30 p-4">
            <p class="text-sm text-zinc-300">{{ t('video.introSuggestion.instructions') }}</p>
            <div class="mt-4 grid gap-3 sm:grid-cols-3">
              <div class="rounded-xl border border-zinc-800 bg-zinc-950 p-3">
                <p class="text-xs font-bold uppercase tracking-wide text-zinc-500">{{ t('video.introSuggestion.currentTime') }}</p>
                <p class="mt-1 font-mono text-2xl font-semibold text-white">{{ formatClipTime(introSuggestionCurrentTime) }}</p>
              </div>
              <div class="rounded-xl border border-zinc-800 bg-zinc-950 p-3">
                <p class="text-xs font-bold uppercase tracking-wide text-zinc-500">{{ t('video.introSuggestion.start') }}</p>
                <p class="mt-1 font-mono text-2xl font-semibold text-white">{{ formatClipTime(introSuggestionStart) }}</p>
              </div>
              <div class="rounded-xl border border-zinc-800 bg-zinc-950 p-3">
                <p class="text-xs font-bold uppercase tracking-wide text-zinc-500">{{ t('video.introSuggestion.end') }}</p>
                <p class="mt-1 font-mono text-2xl font-semibold text-white">{{ formatClipTime(introSuggestionEnd) }}</p>
              </div>
            </div>
            <div class="mt-4 flex flex-wrap gap-2">
              <button type="button" class="rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-on-accent transition hover:bg-blue-500" @click="setIntroSuggestionPoint('start')">
                {{ t('video.introSuggestion.setStart') }}
              </button>
              <button type="button" class="rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-on-accent transition hover:bg-blue-500" @click="setIntroSuggestionPoint('end')">
                {{ t('video.introSuggestion.setEnd') }}
              </button>
              <button type="button" :disabled="!canPreviewIntroSuggestion" class="rounded-xl bg-zinc-800 px-4 py-2 text-sm font-semibold text-zinc-200 transition hover:bg-zinc-700 disabled:cursor-not-allowed disabled:opacity-50" @click="previewIntroSuggestionRange">
                {{ t('video.introSuggestion.previewRange') }}
              </button>
            </div>
          </div>

          <p class="mt-2 text-xs text-zinc-500">
            {{ t('video.introSuggestion.currentTiming', { start: formatClipTime(currentSeriesEpisode?.intro_start_seconds || 0), end: formatClipTime(currentSeriesEpisode?.intro_end_seconds || 0) }) }}
          </p>

          <label class="mt-4 block text-sm font-semibold text-zinc-300">
            {{ t('video.introSuggestion.note') }}
            <textarea
              v-model="introSuggestionNote"
              rows="3"
              maxlength="500"
              class="mt-2 w-full rounded-xl border border-zinc-700 bg-zinc-900 px-3 py-2 text-white outline-none focus:border-primary-400"
              :placeholder="t('video.introSuggestion.notePlaceholder')"
            />
          </label>

          <p v-if="introSuggestionError" class="mt-3 text-sm text-red-300">{{ introSuggestionError }}</p>
          <p v-if="introSuggestionSuccess" class="mt-3 text-sm text-green-300">{{ introSuggestionSuccess }}</p>

          <div class="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <button type="button" class="rounded-xl bg-zinc-800 px-4 py-2 text-sm font-semibold text-zinc-200 transition hover:bg-zinc-700" @click="closeIntroSuggestionDialog">
              {{ t('common.cancel') }}
            </button>
            <button
              type="button"
              class="rounded-xl bg-primary-600 px-4 py-2 text-sm font-bold text-on-primary transition hover:bg-primary-500 disabled:cursor-not-allowed disabled:opacity-60"
              :disabled="introSuggestionSubmitting"
              @click="submitIntroSuggestion"
            >
              {{ introSuggestionSubmitting ? t('video.introSuggestion.submitting') : t('video.introSuggestion.submit') }}
            </button>
          </div>
        </div>
      </div>

      <!-- Mobile Playlist Queue -->
      <div v-if="isQueuePlayback && playlistVideos.length > 0" class="mt-8 lg:hidden">
        <div class="mb-3 rounded-xl bg-white/[0.04] p-4">
          <div class="flex items-center justify-between gap-3 mb-2">
            <div>
              <h2 class="text-base font-semibold">{{ queueHeading }}</h2>
              <NuxtLink :to="queueSourceLink" class="block truncate text-sm text-zinc-400 hover:text-white">
                {{ currentPlaylistName }}
              </NuxtLink>
            </div>
            <button
              v-if="playlistVideos.length > 3"
              @click="isPlaylistQueueExpanded = !isPlaylistQueueExpanded"
              class="watch-pill shrink-0 text-xs"
            >
              {{ isPlaylistQueueExpanded ? 'Show less' : 'Show all' }}
            </button>
          </div>
          <p class="text-xs text-gray-500">
            {{ isPlaylistQueueExpanded ? playlistVideos.length : Math.min(3, playlistVideos.length) }} / {{ playlistVideos.length }}
          </p>
        </div>

        <div class="space-y-2">
          <NuxtLink
            v-for="item in playlistQueueVideos"
            :key="`${item.video.id}-${item.index}`"
            :to="queueVideoLink(item.video.id, item.index)"
            :class="item.index === currentVideoIndex ? 'bg-white/[0.08]' : 'hover:bg-white/[0.04]'"
            class="group block rounded-xl p-2 transition"
          >
            <div class="flex gap-3 min-w-0">
              <div class="relative aspect-video w-28 flex-shrink-0 overflow-hidden rounded-lg bg-zinc-800">
                <img loading="lazy" decoding="async"
                  v-if="item.video.thumbnail_url"
                  v-bind="responsiveImage(item.video.thumbnail_url, '64px')"
                  :alt="item.video.title"
                  class="w-full h-full object-cover"
                />
                <div v-else class="w-full h-full flex items-center justify-center text-gray-400 text-xs">
                  {{ t('playlists.noThumbnail') }}
                </div>
                <div class="watch-thumb-badge watch-thumb-badge--start">
                  {{ isPlayingFromSeries ? `S${item.video.season_number} E${item.video.episode_number}` : item.index + 1 }}
                </div>
              </div>

              <div class="flex-1 min-w-0">
                <p class="line-clamp-2 text-sm font-medium leading-5 text-zinc-100">
                  {{ item.video.title }}
                </p>
                <p class="text-xs text-gray-500 mt-1">
                  {{ item.video.channel?.name || t('playlists.unknownChannel') }}
                </p>
              </div>
            </div>
          </NuxtLink>
        </div>
      </div>

      <!-- Comments Section -->
      <div v-if="video" class="mt-8">
        <h2 class="mb-5 text-lg font-semibold">{{ t('video.comments') }}</h2>

        <!-- Comment Form -->
        <div v-if="isLoggedIn && (userChannels.length > 0 || (activeAccount !== userId && activeAccount !== 'personal'))" class="comment-composer mb-6 rounded-xl bg-white/[0.04] p-4">
          <!-- Channel Selector (if on personal account and have channels) -->
          <div v-if="(activeAccount === userId || activeAccount === 'personal') && userChannels.length > 0" class="mb-3">
            <label class="text-xs text-gray-400 block mb-2">{{ t('video.commentAs') }}</label>
            <select
              v-model="personalAccountSelectedChannel"
              class="w-full bg-zinc-800 border border-zinc-700 rounded px-3 py-2 text-white text-sm focus:outline-none focus:border-primary-500"
            >
              <option v-for="channel in userChannels" :key="channel.id" :value="channel.id">
                {{ channel.name }}
              </option>
            </select>
          </div>

          <div class="flex gap-3 mb-4">
            <AvatarFallback
              :src="getChannelAvatarUrl((activeAccount === userId || activeAccount === 'personal') ? personalAccountSelectedChannel : activeAccount)"
              :name="selectedChannelName"
              class="h-9 w-9 flex-shrink-0 text-xs"
            />
            <textarea
              v-model="newCommentText"
              :placeholder="t('video.addComment')"
              maxlength="500"
              rows="3"
              class="flex-1 bg-zinc-800 border border-zinc-700 rounded px-3 py-1 text-white text-sm focus:outline-none focus:border-blue-500 resize-none"
            />
          </div>
          <div class="flex gap-2 justify-between">
            <button
              type="button"
              @click="showGiphyPicker = true"
              class="comment-secondary-action px-3 py-2 text-gray-400 hover:text-white transition text-sm flex items-center gap-1"
              :title="t('video.addGif')"
            >
              <span>GIF</span>
            </button>
            <div class="flex gap-2">
              <button
                @click="newCommentText = ''"
                class="comment-secondary-action px-4 py-2 text-gray-400 hover:text-white transition text-sm"
              >
                {{ t('video.cancel') }}
              </button>
              <button
                @click="postComment"
                :disabled="!newCommentText.trim() || isPostingComment"
                class="comment-submit-action px-4 py-2 bg-primary-600 hover:bg-primary-700 text-on-primary rounded transition disabled:opacity-50 disabled:cursor-not-allowed text-sm"
              >
                {{ isPostingComment ? t('video.posting') : t('video.comment') }}
              </button>
            </div>
          </div>
          <p class="text-xs text-gray-500 mt-2">{{ newCommentText.length }}/500</p>
        </div>

        <!-- Login prompt for non-logged-in users -->
        <div v-else-if="!isLoggedIn" class="mb-6 flex items-center justify-between gap-4 rounded-xl bg-white/[0.04] px-4 py-3">
          <p class="text-sm text-zinc-400">{{ t('video.signInToComment') }}</p>
          <NuxtLink :to="localePath('/login')" class="watch-pill watch-pill--primary shrink-0">
            {{ t('app.login') }}
          </NuxtLink>
        </div>

        <!-- Personal account - clickable area to show dialog (only if no channels) -->
        <div v-else-if="(activeAccount === 'personal' || activeAccount === userId) && userChannels.length === 0" class="mb-6 flex items-center justify-between gap-4 rounded-xl bg-white/[0.04] px-4 py-3">
          <p class="text-sm text-zinc-400">{{ t('video.createChannelToComment') }}</p>
          <NuxtLink
            :to="localePath('/create-channel')"
            class="watch-pill watch-pill--primary shrink-0"
            @click="showCreateChannelDialog = false"
          >
            {{ t('video.createChannel') }}
          </NuxtLink>
        </div>

        <!-- Comments List -->
        <div class="w-full min-w-0 space-y-4">
          <div v-if="comments.length === 0" class="py-6 text-sm text-zinc-500">
            {{ t('video.noComments') }}
          </div>

          <CommentNode
            v-for="comment in comments"
            :key="comment.id"
            :comment="comment"
            :is-logged-in="isLoggedIn"
            :failed-comment-avatars="failedCommentAvatars"
            :posting-reply-map="postingReplyForCommentId"
            :toggling-comment-like-map="togglingCommentLikeMap"
            :comments-by-id="commentsById"
            :highlighted-comment-id="highlightedCommentId"
            :target-comment-id="targetCommentId"
            :is-comment-owner="isCommentOwner"
            :get-comment-avatar-url="getCommentAvatarUrl"
            :get-time-ago="getTimeAgo"
            :on-post-reply="postReply"
            :on-delete-comment="deleteUserComment"
            :on-toggle-comment-like="toggleCommentLike"
            :on-navigate-to-channel="navigateToChannel"
            :on-jump-to-comment="jumpToComment"
          />
        </div>
      </div>

    </div>

    <!-- Mobile Related Videos -->
    <div v-if="relatedItems.length > 0" class="lg:hidden mt-8 px-4">
      <GilAdsBanner
        :placement="GILADS_PLACEMENTS.videoSidebarSquare"
        type="banner"
        size="600x600"
        variant="square"
        :context="{ page: 'watch', videoId: id, channelId: video?.channel?.id }"
        :fallback-title="t('video.sponsorFallback')"
        class="mb-5"
      />
      <h2 class="mb-3 text-base font-semibold">{{ t('video.relatedVideos') }}</h2>

      <div class="relative">
        <button
          @click="scrollCarousel('left')"
          class="absolute left-0 top-1/3 -translate-y-1/2 z-10 bg-black bg-opacity-70 hover:bg-opacity-100 rounded-full p-2 transition"
        >
          <svg class="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 19l-7-7 7-7" />
          </svg>
        </button>

        <div ref="carouselContainer" class="overflow-x-auto pb-2 px-8" style="scrollbar-width: none; -ms-overflow-style: none;">
          <div class="flex gap-3 whitespace-nowrap" style="-webkit-overflow-scrolling: touch;">
            <NuxtLink
              v-for="relatedVideo in relatedItems"
              :key="relatedVideo.id"
              :to="relatedItemLink(relatedVideo)"
              class="inline-block hover:opacity-80 transition flex-shrink-0"
            >
              <div class="bg-zinc-800 rounded overflow-hidden w-40 aspect-video mb-1.5 relative">
                <img loading="lazy" decoding="async"
                  class="w-full h-full object-cover"
                  v-bind="responsiveImage(resolveMediaUrl(relatedVideo.thumbnail_url), '160px')"
                  :alt="relatedVideo.title"
                />
                <span v-if="relatedVideo.kind" class="watch-thumb-badge watch-thumb-badge--kind">{{ relatedVideo.kindLabel }}</span>
                <span v-else-if="relatedVideo.geel" class="watch-thumb-badge watch-thumb-badge--kind watch-thumb-badge--geel"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" d="M8.25 2.75h7.5a2.25 2.25 0 0 1 2.25 2.25v14a2.25 2.25 0 0 1-2.25 2.25h-7.5A2.25 2.25 0 0 1 6 19V5a2.25 2.25 0 0 1 2.25-2.25ZM10.5 9.25v5.5L15 12l-4.5-2.75Z" /></svg>{{ t('geels.shelfTitle') }}</span>
                <div v-if="isVideo8K(relatedVideo.width)" class="watch-thumb-badge watch-thumb-badge--quality">{{ t('video.eightKBadge') }}</div>
                <div v-if="isVideo4K(relatedVideo.width)" class="watch-thumb-badge watch-thumb-badge--quality">{{ t('video.fourKBadge') }}</div>
                <span v-if="formatVideoDuration(relatedVideo.duration_seconds)" class="watch-thumb-badge tabular-nums">{{ formatVideoDuration(relatedVideo.duration_seconds) }}</span>
                <div v-if="videoProgressPercent(relatedVideo.id) > 0" class="absolute inset-x-0 bottom-0 h-1 bg-black/55">
                  <div class="h-full bg-primary-600" :style="{ width: `${videoProgressPercent(relatedVideo.id)}%` }" />
                </div>
              </div>
              <p class="text-xs font-semibold line-clamp-2 w-40">{{ relatedVideo.title }}</p>
              <div v-if="!relatedVideo.kind" class="flex items-center gap-1">
                <NuxtLink :to="localePath(`/channel/${relatedVideo.channel?.id}`)" class="text-xs text-zinc-400 transition hover:text-zinc-200">{{ relatedVideo.channel?.name }}</NuxtLink>
                <VerifiedBadge :verified="relatedVideo.channel?.verified || false" size="sm" />
              </div>
              <p v-if="!relatedVideo.kind" class="text-xs text-gray-500">{{ formatViews(relatedVideo.views) }} {{ t('video.views') }}</p>
              <p v-else class="text-xs text-zinc-400">{{ relatedVideo.meta }}</p>
            </NuxtLink>
          </div>
        </div>

        <button
          @click="scrollCarousel('right')"
          class="absolute right-0 top-1/3 -translate-y-1/2 z-10 bg-black bg-opacity-70 hover:bg-opacity-100 rounded-full p-2 transition"
        >
          <svg class="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7" />
          </svg>
        </button>
      </div>
    </div>

    <!-- Right: Sidebar (full width on mobile as carousel, wider on tablet, sidebar on lg) -->
    <div class="hidden w-full lg:block lg:w-[22rem] lg:flex-shrink-0 xl:w-[25rem]">
      <div class="md:sticky md:top-6">
        <GilAdsBanner
          :placement="GILADS_PLACEMENTS.videoSidebarSquare"
          type="banner"
          size="600x600"
          variant="square"
          :context="{ page: 'watch', videoId: id, channelId: video?.channel?.id }"
          :fallback-title="t('video.sponsorFallback')"
          class="mb-4"
        />

        <!-- Playlist Queue (when playing from playlist) -->
        <div v-if="isQueuePlayback && playlistVideos.length > 0" class="px-4 md:px-0">
          <div
            class="relative mb-4 cursor-pointer rounded-xl bg-white/[0.04] p-4 transition hover:bg-white/[0.06]"
            role="button"
            tabindex="0"
            @click="isPlaylistQueueExpanded = !isPlaylistQueueExpanded"
            @keydown.enter.prevent="isPlaylistQueueExpanded = !isPlaylistQueueExpanded"
            @keydown.space.prevent="isPlaylistQueueExpanded = !isPlaylistQueueExpanded"
          >
            <div class="absolute top-3 right-3 inline-flex h-8 w-8 items-center justify-center rounded-full bg-zinc-800/90 text-white shadow-lg ring-1 ring-white/10 transition group-hover:bg-zinc-700">
              <svg v-if="isPlaylistQueueExpanded" xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                <path fill-rule="evenodd" d="M14.707 12.707a1 1 0 01-1.414 0L10 9.414l-3.293 3.293a1 1 0 01-1.414-1.414l4-4a1 1 0 011.414 0l4 4a1 1 0 010 1.414z" clip-rule="evenodd" />
              </svg>
              <svg v-else xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                <path fill-rule="evenodd" d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" clip-rule="evenodd" />
              </svg>
            </div>

            <div class="min-w-0 pr-12">
              <h2 class="text-base font-semibold">{{ queueHeading }}</h2>
              <NuxtLink :to="queueSourceLink" class="block truncate text-sm text-zinc-400 hover:text-white">
                {{ currentPlaylistName }}
              </NuxtLink>
              <div class="mt-2 flex flex-wrap items-center gap-2 text-xs text-gray-400">
                <span>
                  {{ currentVideoIndex + 1 }} / {{ playlistVideos.length }}
                </span>
              </div>
            </div>
          </div>

          <h3 class="mb-2 text-sm font-medium text-zinc-400">{{ t('playlists.upNext') }}</h3>
          
          <div class="space-y-2">
            <NuxtLink
              v-for="item in playlistQueueVideos"
              :key="`${item.video.id}-${item.index}`"
              :to="queueVideoLink(item.video.id, item.index)"
              :class="item.index === currentVideoIndex ? 'bg-white/[0.08]' : 'hover:bg-white/[0.04]'"
              class="group block rounded-xl p-2 transition"
            >
              <div class="flex gap-3 min-w-0">
                <!-- Thumbnail -->
                <div class="relative aspect-video w-28 flex-shrink-0 overflow-hidden rounded-lg bg-zinc-800">
                  <img loading="lazy" decoding="async"
                    v-if="item.video.thumbnail_url"
                    v-bind="responsiveImage(item.video.thumbnail_url, '64px')"
                    :alt="item.video.title"
                    class="w-full h-full object-cover"
                  />
                  <div v-else class="w-full h-full flex items-center justify-center text-gray-400 text-xs">
                    {{ t('playlists.noThumbnail') }}
                  </div>
                  <!-- Video index badge -->
                  <div class="watch-thumb-badge watch-thumb-badge--start">
                    {{ isPlayingFromSeries ? `S${item.video.season_number} E${item.video.episode_number}` : item.index + 1 }}
                  </div>
                </div>

                <!-- Video Info -->
                <div class="flex-1 min-w-0">
                  <p class="line-clamp-2 text-sm font-medium leading-5 text-zinc-100">
                    {{ item.video.title }}
                  </p>
                  <p class="text-xs text-gray-500 mt-1">
                    {{ item.video.channel?.name || (!isPlayingFromSeries ? t('playlists.unknownChannel') : '') }}
                  </p>
                </div>
              </div>
            </NuxtLink>
          </div>
        </div>

        <!-- Related Videos -->
        <div v-else class="px-4 md:px-0">
          <h2 class="mb-3 text-base font-semibold">{{ t('video.relatedVideos') }}</h2>
          
          <!-- Mobile: Horizontal Carousel (hidden on md and above) -->
          <div class="md:hidden relative">
            <!-- Left Arrow -->
            <button
              @click="scrollCarousel('left')"
              class="absolute left-0 top-1/3 -translate-y-1/2 z-10 bg-black bg-opacity-70 hover:bg-opacity-100 rounded-full p-2 transition"
            >
              <svg class="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 19l-7-7 7-7" />
              </svg>
            </button>
            <div ref="carouselContainer" class="overflow-x-auto pb-2 px-8" style="scrollbar-width: none; -ms-overflow-style: none;">
              <div class="flex gap-3 whitespace-nowrap" style="-webkit-overflow-scrolling: touch;">
                <NuxtLink
                  v-for="relatedVideo in relatedItems"
                  :key="relatedVideo.id"
                  :to="relatedItemLink(relatedVideo)"
                  class="inline-block hover:opacity-80 transition flex-shrink-0"
                >
                  <div class="bg-zinc-800 rounded overflow-hidden w-40 aspect-video mb-1.5 relative">
                    <img loading="lazy" decoding="async"
                      class="w-full h-full object-cover"
                      v-bind="responsiveImage(resolveMediaUrl(relatedVideo.thumbnail_url), '160px')"
                      :alt="relatedVideo.title"
                    />
                    <span v-if="relatedVideo.kind" class="watch-thumb-badge watch-thumb-badge--kind">{{ relatedVideo.kindLabel }}</span>
                    <span v-else-if="relatedVideo.geel" class="watch-thumb-badge watch-thumb-badge--kind watch-thumb-badge--geel"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" d="M8.25 2.75h7.5a2.25 2.25 0 0 1 2.25 2.25v14a2.25 2.25 0 0 1-2.25 2.25h-7.5A2.25 2.25 0 0 1 6 19V5a2.25 2.25 0 0 1 2.25-2.25ZM10.5 9.25v5.5L15 12l-4.5-2.75Z" /></svg>{{ t('geels.shelfTitle') }}</span>
                    <div v-if="isVideo8K(relatedVideo.width)" class="watch-thumb-badge watch-thumb-badge--quality">{{ t('video.eightKBadge') }}</div>
                    <div v-if="isVideo4K(relatedVideo.width)" class="watch-thumb-badge watch-thumb-badge--quality">{{ t('video.fourKBadge') }}</div>
                    <span v-if="formatVideoDuration(relatedVideo.duration_seconds)" class="watch-thumb-badge tabular-nums">{{ formatVideoDuration(relatedVideo.duration_seconds) }}</span>
                    <div v-if="videoProgressPercent(relatedVideo.id) > 0" class="absolute inset-x-0 bottom-0 h-1 bg-black/55">
                      <div class="h-full bg-primary-600" :style="{ width: `${videoProgressPercent(relatedVideo.id)}%` }" />
                    </div>
                  </div>
                  <p class="text-xs font-semibold line-clamp-2 w-40">{{ relatedVideo.title }}</p>
                  <div v-if="!relatedVideo.kind" class="flex items-center gap-1">
                    <NuxtLink :to="localePath(`/channel/${relatedVideo.channel?.id}`)" class="text-xs text-zinc-400 transition hover:text-zinc-200">{{ relatedVideo.channel?.name }}</NuxtLink>
                    <VerifiedBadge :verified="relatedVideo.channel?.verified || false" size="sm" />
                  </div>
                  <p v-if="!relatedVideo.kind" class="text-xs text-gray-500">{{ formatViews(relatedVideo.views) }} {{ t('video.views') }}</p>
                  <p v-else class="text-xs text-zinc-400">{{ relatedVideo.meta }}</p>
                </NuxtLink>
              </div>
            </div>
            <!-- Right Arrow -->
            <button
              @click="scrollCarousel('right')"
              class="absolute right-0 top-1/3 -translate-y-1/2 z-10 bg-black bg-opacity-70 hover:bg-opacity-100 rounded-full p-2 transition"
            >
              <svg class="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7" />
              </svg>
            </button>
          </div>
          
          <!-- Tablet: 2x2 Grid (shown on md to lg) -->
          <div class="hidden md:grid lg:hidden grid-cols-2 gap-2">
            <NuxtLink
              v-for="relatedVideo in relatedItems"
              :key="relatedVideo.id"
              :to="relatedItemLink(relatedVideo)"
              class="block hover:opacity-80 transition"
            >
              <div class="bg-zinc-800 rounded overflow-hidden w-full aspect-video mb-2 relative">
                <img loading="lazy" decoding="async"
                  class="w-full h-full object-cover"
                  v-bind="responsiveImage(resolveMediaUrl(relatedVideo.thumbnail_url), '50vw')"
                  :alt="relatedVideo.title"
                />
                <span v-if="relatedVideo.kind" class="watch-thumb-badge watch-thumb-badge--kind">{{ relatedVideo.kindLabel }}</span>
                <span v-else-if="relatedVideo.geel" class="watch-thumb-badge watch-thumb-badge--kind watch-thumb-badge--geel"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" d="M8.25 2.75h7.5a2.25 2.25 0 0 1 2.25 2.25v14a2.25 2.25 0 0 1-2.25 2.25h-7.5A2.25 2.25 0 0 1 6 19V5a2.25 2.25 0 0 1 2.25-2.25ZM10.5 9.25v5.5L15 12l-4.5-2.75Z" /></svg>{{ t('geels.shelfTitle') }}</span>
                <div v-if="isVideo8K(relatedVideo.width)" class="watch-thumb-badge watch-thumb-badge--quality">{{ t('video.eightKBadge') }}</div>
                <div v-if="isVideo4K(relatedVideo.width)" class="watch-thumb-badge watch-thumb-badge--quality">{{ t('video.fourKBadge') }}</div>
                <span v-if="formatVideoDuration(relatedVideo.duration_seconds)" class="watch-thumb-badge tabular-nums">{{ formatVideoDuration(relatedVideo.duration_seconds) }}</span>
                <div v-if="videoProgressPercent(relatedVideo.id) > 0" class="absolute inset-x-0 bottom-0 h-1 bg-black/55">
                  <div class="h-full bg-primary-600" :style="{ width: `${videoProgressPercent(relatedVideo.id)}%` }" />
                </div>
              </div>
              <p class="text-sm font-semibold line-clamp-2">{{ relatedVideo.title }}</p>
              <div v-if="!relatedVideo.kind" class="flex items-center gap-1">
                <NuxtLink :to="localePath(`/channel/${relatedVideo.channel?.id}`)" class="text-xs text-zinc-400 transition hover:text-zinc-200">{{ relatedVideo.channel?.name }}</NuxtLink>
                <VerifiedBadge :verified="relatedVideo.channel?.verified || false" size="sm" />
              </div>
              <p v-if="!relatedVideo.kind" class="text-xs text-gray-500">{{ formatViews(relatedVideo.views) }} {{ t('video.views') }}</p>
              <p v-else class="text-xs text-zinc-400">{{ relatedVideo.meta }}</p>
            </NuxtLink>
          </div>
          
          <!-- Desktop: compact rows -->
          <div class="hidden space-y-1 lg:block">
            <NuxtLink
              v-for="relatedVideo in relatedItems"
              :key="relatedVideo.id"
              :to="relatedItemLink(relatedVideo)"
              class="group -mx-1.5 flex gap-3 rounded-xl p-1.5 transition hover:bg-white/[0.04]"
            >
              <div class="relative aspect-video w-40 shrink-0 overflow-hidden rounded-lg bg-zinc-800">
                <img loading="lazy" decoding="async"
                  class="h-full w-full object-cover"
                  v-bind="responsiveImage(resolveMediaUrl(relatedVideo.thumbnail_url), '160px')"
                  alt=""
                />
                <span v-if="relatedVideo.kind" class="watch-thumb-badge watch-thumb-badge--kind">{{ relatedVideo.kindLabel }}</span>
                <span v-else-if="relatedVideo.geel" class="watch-thumb-badge watch-thumb-badge--kind watch-thumb-badge--geel"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" d="M8.25 2.75h7.5a2.25 2.25 0 0 1 2.25 2.25v14a2.25 2.25 0 0 1-2.25 2.25h-7.5A2.25 2.25 0 0 1 6 19V5a2.25 2.25 0 0 1 2.25-2.25ZM10.5 9.25v5.5L15 12l-4.5-2.75Z" /></svg>{{ t('geels.shelfTitle') }}</span>
                <span v-if="isVideo8K(relatedVideo.width) || isVideo4K(relatedVideo.width)" class="watch-thumb-badge watch-thumb-badge--quality">{{ isVideo8K(relatedVideo.width) ? t('video.eightKBadge') : t('video.fourKBadge') }}</span>
                <span v-if="formatVideoDuration(relatedVideo.duration_seconds)" class="watch-thumb-badge tabular-nums">{{ formatVideoDuration(relatedVideo.duration_seconds) }}</span>
                <div v-if="videoProgressPercent(relatedVideo.id) > 0" class="absolute inset-x-0 bottom-0 h-[3px] bg-white/20">
                  <div class="h-full bg-primary-600" :style="{ width: `${videoProgressPercent(relatedVideo.id)}%` }" />
                </div>
              </div>
              <div class="min-w-0 flex-1 py-0.5">
                <p class="line-clamp-2 text-sm font-medium leading-5 text-zinc-100">{{ relatedVideo.title }}</p>
                <p v-if="!relatedVideo.kind" class="mt-1 flex items-center gap-1 text-xs text-zinc-400">
                  <span class="truncate">{{ relatedVideo.channel?.name }}</span>
                  <VerifiedBadge :verified="relatedVideo.channel?.verified || false" size="sm" />
                </p>
                <p v-if="!relatedVideo.kind" class="text-xs text-zinc-500">{{ formatViews(relatedVideo.views) }} {{ t('video.views') }}</p>
                <p v-else class="text-xs text-zinc-400">{{ relatedVideo.meta }}</p>
              </div>
            </NuxtLink>
          </div>
        </div>
      </div>
    </div>

    <!-- Create Channel Dialog -->
    <div v-if="showCreateChannelDialog" class="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-50 p-4">
      <div class="bg-zinc-900 rounded-lg p-8 max-w-md w-full border border-zinc-700">
        <h3 class="text-2xl font-bold mb-4">{{ t('video.createChannelComment') }}</h3>
        
        <p class="text-gray-300 mb-6">
          {{ t('video.createChannelToComment') }}
        </p>

        <div class="space-y-3">
          <NuxtLink
            :to="localePath('/create-channel')"
            class="block w-full px-4 py-3 bg-blue-600 hover:bg-blue-700 text-on-accent rounded transition text-center font-semibold"
            @click="showCreateChannelDialog = false"
          >
            {{ t('video.createChannel') }}
          </NuxtLink>
          
          <button
            @click="showCreateChannelDialog = false"
            class="w-full px-4 py-3 bg-zinc-800 hover:bg-zinc-700 rounded transition text-center"
          >
            {{ t('app.later') }}
          </button>
        </div>
      </div>
    </div>

    <!-- Error Dialog -->
    <div v-if="showErrorDialog" class="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-50 p-4">
      <div class="bg-zinc-900 rounded-lg p-8 max-w-md w-full border border-zinc-700">
        <h3 class="text-2xl font-bold mb-4">{{ t('video.error') }}</h3>
        
        <p class="text-gray-300 mb-6">
          {{ errorMessage }}
        </p>

        <button
          @click="showErrorDialog = false"
          class="w-full px-4 py-3 bg-blue-600 hover:bg-blue-700 text-on-accent rounded transition text-center font-semibold"
        >
          {{ t('video.close') }}
        </button>
      </div>
    </div>

    <!-- Explicit Content Warning Modal -->
    <div v-if="showExplicitWarning" class="fixed inset-0 bg-black bg-opacity-90 flex items-center justify-center z-50 p-4">
      <div class="bg-zinc-900 rounded-lg p-8 max-w-md w-full border-2 border-red-700">
        <!-- Warning Icon -->
        <div class="flex justify-center mb-4">
          <div class="bg-red-900 rounded-full p-4">
            <svg class="w-12 h-12 text-red-400" fill="currentColor" viewBox="0 0 20 20">
              <path fill-rule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clip-rule="evenodd" />
            </svg>
          </div>
        </div>

        <h2 class="text-2xl font-bold text-center mb-3 text-red-400">{{ t('video.eighteen') }}</h2>
        
        <p class="text-gray-300 text-center mb-6">
          {{ t('video.matureContentWarning') }}
        </p>

        <!-- Never Show Again Checkbox -->
        <div class="flex items-center gap-3 bg-zinc-800 border border-zinc-700 rounded p-3 mb-6">
          <input
            v-model="neverShowExplicitWarningAgain"
            type="checkbox"
            id="never-show-explicit"
            class="w-4 h-4 rounded cursor-pointer accent-red-500"
          />
          <label for="never-show-explicit" class="text-sm text-gray-300 cursor-pointer">
            {{ t('video.dontShowWarning') }}
          </label>
        </div>

        <!-- Action Buttons -->
        <div class="space-y-3">
          <button
            @click="continueToVideo"
            class="w-full px-4 py-3 bg-red-600 hover:bg-red-700 rounded transition text-center font-semibold text-white"
          >
            {{ t('video.iUnderstand') }}
          </button>
          
          <button
            @click="goBackHome"
            class="w-full px-4 py-3 bg-zinc-700 hover:bg-zinc-600 rounded transition text-center font-semibold text-white"
          >
            {{ t('video.goBackHome') }}
          </button>
        </div>
      </div>
    </div>

  </div>

  <!-- Giphy Picker Modal -->
  <GiphyPicker 
    :is-open="showGiphyPicker"
    @close="showGiphyPicker = false"
    @select="handleGiphySelect"
  />

  <!-- Add to Playlist Modal (client-only to avoid SSR teleport/hydration issues) -->
  <client-only>
    <AddToPlaylistModal
      :is-open="showAddToPlaylist"
      :video-id="id"
      @close="showAddToPlaylist = false"
      @select="handlePlaylistSelect"
      @create-new="handleCreateNewPlaylist"
    />
  </client-only>

  <div
    v-if="showWatchPartyDialog"
    class="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
    @click.self="showWatchPartyDialog = false"
  >
    <div class="w-full max-w-md rounded-lg border border-zinc-700 bg-zinc-900 p-6 shadow-xl">
      <h2 class="text-xl font-bold">{{ t('watchParty.dialog.title') }}</h2>
      <p class="mt-2 text-sm leading-6 text-zinc-400">
        {{ t('watchParty.dialog.body') }}
      </p>

      <label class="mt-5 block text-sm font-semibold text-zinc-300">{{ t('watchParty.visibility') }}</label>
      <select
        v-model="watchPartyVisibility"
        class="mt-2 w-full rounded bg-zinc-800 px-3 py-2 text-sm text-white outline-none ring-1 ring-zinc-700 focus:ring-primary-500"
      >
        <option value="private">{{ t('playlists.private') }}</option>
        <option value="public">{{ t('playlists.public') }}</option>
      </select>

      <label class="mt-5 block text-sm font-semibold text-zinc-300">{{ t('watchParty.dialog.partyType') }}</label>
      <select
        v-model="watchPartyType"
        class="mt-2 w-full rounded bg-zinc-800 px-3 py-2 text-sm text-white outline-none ring-1 ring-zinc-700 focus:ring-primary-500"
      >
        <option value="queue">{{ t('watchParty.dialog.partyTypes.queue') }}</option>
        <option value="single">{{ t('watchParty.dialog.partyTypes.single') }}</option>
      </select>
      <p class="mt-2 text-xs text-zinc-500">
        {{ t('watchParty.dialog.partyTypeHelp') }}
      </p>

      <div class="mt-6 flex justify-end gap-3">
        <button
          type="button"
          class="rounded bg-zinc-700 px-4 py-2 text-sm font-semibold hover:bg-zinc-600"
          @click="showWatchPartyDialog = false"
        >
          {{ t('common.cancel') }}
        </button>
        <button
          type="button"
          class="rounded bg-primary-600 px-4 py-2 text-sm font-semibold text-on-primary hover:bg-primary-700 disabled:opacity-60"
          :disabled="creatingWatchParty"
          @click="startWatchParty"
        >
          {{ creatingWatchParty ? t('watchParty.starting') : t('watchParty.startParty') }}
        </button>
      </div>

      <p v-if="watchPartyError" class="mt-3 text-sm text-red-300">{{ watchPartyError }}</p>
    </div>
  </div>
</template>

<script setup lang="ts">
import GilAdsVideoPlayer from '~/app/components/ads/GilAdsVideoPlayer.vue'
import VideoPlayer from '~/app/components/videoplayer/VideoPlayer.vue'
import ClipEditor from '~/app/components/videoplayer/ClipEditor.vue'
import TitleLogo from '~/app/components/TitleLogo.vue'
import { titleLogoUrl } from '~/app/utils/titleLogo'
import SpecularButton from '~/app/components/SpecularButton.vue'
import { activeSubscriptionChannelID, getChannelSubscription, subscribeToChannel, unsubscribeFromChannel } from '~/app/service/subscriptions'
import GilAdsBanner from '~/app/components/ads/GilAdsBanner.vue'
import AvatarFallback from '~/app/components/AvatarFallback.vue'
import VerifiedBadge from '~/app/components/VerifiedBadge.vue'
import CommentNode from '~/app/components/comments/CommentNode.vue'
import { splitTimestamps, TIMESTAMP_SEEK_KEY } from '~/app/utils/timestamps'
import GiphyPicker from '~/app/components/GiphyPicker.vue'
import AddToPlaylistModal from '~/app/components/AddToPlaylistModal.vue'
import { GILADS_PLACEMENTS } from '~/app/service/gilads'
import SaveOfflineButton from '~/app/components/desktop/SaveOfflineButton.vue'
import { getVideo, getRelatedVideos, getRelatedMedia, incrementViews, likeVideo, unlikeVideo, dislikeVideo, undislikeVideo, checkIfLiked, getWatchProgress, getWatchProgressMap, saveWatchProgress, createVideoClip, getVideoClips, downloadVideo as downloadVideoService } from '~/app/service/videos'
import { getSeries, getSeriesEpisodeContext, getSeriesTrailerContext, suggestSeriesEpisodeIntro } from '~/app/service/series'
import { getMovieVideoContext, getMovieTrailerContext } from '~/app/service/movies'
import { consumePlaybackIntroSkip, skipPlaybackIntroFor } from '~/app/service/playbackIntro'
import { getMusicVideoContext, type MusicTrack } from '~/app/service/music'
import { useMusicPlayer } from '~/app/composables/useMusicPlayer'
import { createWatchParty } from '~/app/service/watchParties'
import { getVideoComments, postComment as apiPostComment, deleteComment, likeComment, unlikeComment } from '~/app/service/comments'
import { insertGiphyIntoComment, type GiphyGif } from '~/app/utils/giphy'
import { formatVideoDuration, getTimeAgo } from '~/app/utils/time'
import { formatViews } from '~/app/utils/format'
import { imageVariantSrcset, imageVariantUrl, isVideo4K, isVideo8K, resolveAvatarUrl, resolveMediaUrl, responsiveImage } from '~/app/utils/media'
import { useMetaTags } from '~/app/composables/useMetaTags'
import { computed, nextTick, ref, onMounted, onUnmounted, provide, watch } from 'vue'
import { useRequestHeaders, navigateTo, setResponseStatus } from '#app'
import { useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'

definePageMeta({ middleware: ['geel-redirect'] })

const route = useRoute()
const router = useRouter()
const id = route.params.id as string
const localePath = useLocalePath()
const { t, locale } = useI18n()
const { pause: pauseMusicPlayback } = useMusicPlayer()
const hasCountedView = ref(false)
const requestHeaders = import.meta.server ? useRequestHeaders(['user-agent']) : {}
const isMobileUserAgent = (userAgent = '', maxTouchPoints = 0) => {
  const ua = String(userAgent || '')
  return /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini|Mobile/i.test(ua) ||
    (/Macintosh/i.test(ua) && maxTouchPoints > 1)
}
const isMobileWatchDevice = ref(isMobileUserAgent(import.meta.server ? requestHeaders['user-agent'] : ''))

const isLoggedIn = ref(false)

// Subscribe button beside the channel name (hidden on the viewer's own channel).
const subscriptionActorID = ref('')
const isSubscribedToChannel = ref(false)
const channelSubscriberCount = ref<number | null>(null)
const channelSubscriptionBusy = ref(false)
const channelSubscriptionError = ref('')
const showSubscribeButton = computed(() => {
  const channel = video.value?.channel
  if (!channel?.id) return false
  if (subscriptionActorID.value === channel.id) return false
  return !(isLoggedIn.value && channel.user_id && channel.user_id === userId.value)
})
const loadChannelSubscription = async () => {
  const channelID = video.value?.channel?.id
  if (!channelID) return
  subscriptionActorID.value = activeSubscriptionChannelID()
  try {
    const state = await getChannelSubscription(channelID, subscriptionActorID.value)
    isSubscribedToChannel.value = Boolean(state.subscribed)
    channelSubscriberCount.value = Number(state.subscriber_count || 0)
  } catch (err) {
    console.error('Channel subscription status failed:', err)
  }
}
const toggleChannelSubscription = async () => {
  const channelID = video.value?.channel?.id
  if (!channelID) return
  if (!isLoggedIn.value) {
    await navigateTo(localePath('/login'))
    return
  }
  if (channelSubscriptionBusy.value) return
  channelSubscriptionBusy.value = true
  channelSubscriptionError.value = ''
  try {
    const state = isSubscribedToChannel.value
      ? await unsubscribeFromChannel(channelID, subscriptionActorID.value)
      : await subscribeToChannel(channelID, subscriptionActorID.value)
    isSubscribedToChannel.value = Boolean(state.subscribed)
    channelSubscriberCount.value = Number(state.subscriber_count || 0)
  } catch (err: any) {
    channelSubscriptionError.value = err?.response?.data?.error || t('channelPage.subscriptionError')
  } finally {
    channelSubscriptionBusy.value = false
  }
}
const userId = ref('')
const activeAccount = ref('personal')
const activeChannelName = ref('')
const userChannels = ref<any[]>([])
const personalAccountSelectedChannel = ref('')
const selectedChannelName = ref('')
const failedCommentAvatars = ref({})
type DescriptionPart = {
  text: string
  href?: string
  seconds?: number
}

const comments = ref<any[]>([])
const newCommentText = ref('')
const isPostingComment = ref(false)
const postingReplyForCommentId = ref<Record<string, boolean>>({})
const togglingCommentLikeMap = ref<Record<string, boolean>>({})
const showCreateChannelDialog = ref(false)
const showErrorDialog = ref(false)
const errorMessage = ref('')

const likes = ref(0)
// Dislikes are public, like on Geels; liking and disliking are exclusive.
const dislikes = ref(0)
const isDisliked = ref(false)
const isLiked = ref(false)
const isToggglingLike = ref(false)
const isDownloadingVideo = ref(false)
const downloadStatus = ref('')

const showExplicitWarning = ref(false)
const explicitWarningAccepted = ref(false)
const neverShowExplicitWarningAgain = ref(false)
const highlightedCommentId = ref('')
const pendingJumpCommentID = ref('')
const showGiphyPicker = ref(false)
const showAddToPlaylist = ref(false)
const showWatchPartyDialog = ref(false)
const showVideoActionMenu = ref(false)
const showIntroSuggestionDialog = ref(false)
const introSuggestionStart = ref(0)
const introSuggestionEnd = ref(0)
const introSuggestionNote = ref('')
const introSuggestionSubmitting = ref(false)
const introSuggestionError = ref('')
const introSuggestionSuccess = ref('')
const introSuggestionPreviewing = ref(false)
const introSuggestionPlayerRef = ref<any>(null)
const introSuggestionCurrentTime = ref(0)
const introSuggestionDuration = ref(0)
const introSuggestionInitialTime = ref(0)
const introSuggestionPlayerKey = ref('')
const watchPartyVisibility = ref<'public' | 'private'>('private')
const watchPartyType = ref<'single' | 'queue'>('queue')
const creatingWatchParty = ref(false)
const watchPartyError = ref('')
const trailerSeries = ref<any | null>(null)
const currentSeries = ref<any | null>(null)
const trailerMovie = ref<any | null>(null)
const currentMovie = ref<any | null>(null)
const currentMusicTrack = ref<MusicTrack | null>(null)

const showSidebar = ref(true)

const relatedVideos = ref<any[]>([])
const relatedMedia = ref<any[]>([])

const mediaRatingLabel = (media: any) => media?.content_rating?.rating || ''

const toRelatedMediaItem = (media: any) => {
  const isSeries = media.kind === 'series'
  const details = [
    isSeries
      ? (media.seasons > 1 ? t('video.relatedSeasons', { count: media.seasons }, media.seasons) : t('video.relatedEpisodes', { count: media.episode_count }, media.episode_count))
      : (media.release_year ? String(media.release_year) : ''),
    mediaRatingLabel(media),
  ].filter(Boolean)
  return {
    id: `${media.kind}:${media.id}`,
    kind: media.kind,
    kindLabel: isSeries ? t('video.relatedSeries') : t('video.relatedMovie'),
    title: media.title,
    thumbnail_url: media.backdrop_url || media.poster_url,
    meta: details.join(' · '),
    href: isSeries ? `/gilflix/series?series_id=${media.id}` : `/gilflix/movies?movie_id=${media.id}`,
  }
}

// Movies and whole series are woven into the related list: every third slot,
// starting at the top when the current video is itself a movie or episode.
const relatedItems = computed(() => {
  const media = relatedMedia.value.map(toRelatedMediaItem)
  if (!media.length) return relatedVideos.value
  const items = [...relatedVideos.value]
  const start = currentMovie.value || currentSeries.value ? 0 : 1
  media.forEach((item, index) => {
    items.splice(Math.min(start + index * 3, items.length), 0, item)
  })
  return items
})

const relatedItemLink = (item: any) => localePath(item.kind ? item.href : item.geel ? `/geels/${item.id}` : `/video/${item.id}`)
const watchProgressByVideoId = ref<Record<string, any>>({})
const carouselContainer = ref<HTMLElement | null>(null)

// Playlist playback mode
const isPlayingFromPlaylist = ref(false)
const isPlayingFromSeries = ref(false)
const currentPlaylistId = ref('')
const currentPlaylistName = ref('')
const playlistVideos = ref<any[]>([])
const currentVideoIndex = ref(0)
const isPlaylistQueueExpanded = ref(false)
const resumeStartSeconds = ref(0)
const isDescriptionExpanded = ref(false)
let lastWatchProgressSaveAt = 0

const videoPlayerRef = ref<any>(null)
const clipEditorRef = ref<HTMLElement | null>(null)
const clipsOfThisVideo = ref<any[]>([])
const isClipMode = ref(false)
const isPublishingClip = ref(false)
const clipError = ref('')
const playerCurrentTime = ref(0)
const playerDuration = ref(0)
const MIN_CLIP_SOURCE_SECONDS = 120

const clipAttributionName = computed(() => video.value?.clip?.clipped_by_channel || video.value?.clip?.clipped_by_username || 'User')
const originalVideoLink = computed(() => localePath(`/video/${video.value?.clip?.original_video_id || ''}?start_over=1`))
const originalMomentLink = computed(() => localePath(`/video/${video.value?.clip?.original_video_id || ''}?t=${Math.floor(Number(video.value?.clip?.start_seconds || 0))}`))
// A link to a moment: /video/:id?t=SECONDS starts there instead of the saved position.
const linkedStartSeconds = computed(() => {
  const value = Number(Array.isArray(route.query.t) ? route.query.t[0] : route.query.t)
  return Number.isFinite(value) && value > 0 ? Math.floor(value) : 0
})
const clipVideoLink = (clipId: string) => localePath(`/video/${clipId}`)
const isClipVideo = computed(() => Boolean(video.value?.clip?.original_video_id))
const isMovieOrSeriesContext = computed(() => Boolean(
  route.query.series_id ||
  route.query.movie_id ||
  currentSeries.value ||
  trailerSeries.value ||
  currentMovie.value ||
  trailerMovie.value ||
  video.value?.categories?.some((category: any) => ['movies', 'series'].includes(String(category.slug || '').toLowerCase()))
))
// Known synchronously so the player can hold content back while it checks
// whether the playback intro applies (the backend makes the final call).
const isPlaybackIntroCandidate = computed(() => Boolean(
  route.query.series_id ||
  route.query.movie_id ||
  video.value?.categories?.some((category: any) => ['movies', 'series'].includes(String(category.slug || '').toLowerCase()))
))
const playbackIntroReady = ref(false)
const playbackIntroSuppressed = ref(false)
const canCreateClip = computed(() => isLoggedIn.value && !isClipVideo.value && !isMovieOrSeriesContext.value && Number(playerDuration.value || 0) >= MIN_CLIP_SOURCE_SECONDS)
const canPreviewIntroSuggestion = computed(() => Number(introSuggestionEnd.value || 0) > Number(introSuggestionStart.value || 0))
const clipTitlePlaceholder = computed(() => t('video.clip.titlePlaceholder', { title: watchDisplayTitle.value || '' }))
// While editing, the player stays unconstrained so the editor can seek anywhere;
// only published clips confine playback to their range.
const clipPlaybackStart = computed(() => isClipVideo.value ? Number(video.value?.clip?.start_seconds || 0) : 0)
const clipPlaybackEnd = computed(() => isClipVideo.value ? Number(video.value?.clip?.end_seconds || 0) : 0)
const formatClipTime = (seconds: number) => {
  const total = Math.max(0, Math.floor(Number(seconds || 0)))
  const hours = Math.floor(total / 3600)
  const minutes = Math.floor((total % 3600) / 60)
  const secs = total % 60
  if (hours) return `${hours}:${String(minutes).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
  return `${minutes}:${String(secs).padStart(2, '0')}`
}
const formatClipDuration = (clip: any) => formatClipTime(Number(clip?.clip?.end_seconds || 0) - Number(clip?.clip?.start_seconds || 0))


const normalizeVideoDescription = (value: unknown) => String(value || '')
  .replace(/\r\n/g, '\n')
  .replace(/\r/g, '\n')
  .trim()

// Seeks the watch player to a timestamp clicked in the description or a
// comment, bringing the player into view.
const timestampDuration = () => Number(video.value?.duration_seconds || playerDuration.value || 0)
const seekToTimestamp = (seconds: number) => {
  if (!Number.isFinite(seconds) || seconds < 0) return
  document.querySelector('.watch-player-shell')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
  void videoPlayerRef.value?.playFrom?.(seconds)
}
provide(TIMESTAMP_SEEK_KEY, { seek: seekToTimestamp, duration: timestampDuration })

const linkifyDescriptionText = (text: string): DescriptionPart[] => {
  const parts: DescriptionPart[] = []
  const urlPattern = /((?:https?:\/\/|www\.)[^\s<>"']+)/gi
  let lastIndex = 0
  let match: RegExpExecArray | null
  const duration = timestampDuration()

  while ((match = urlPattern.exec(text)) !== null) {
    if (match.index > lastIndex) {
      parts.push(...splitTimestamps(text.slice(lastIndex, match.index), duration))
    }

    let urlText = match[0]
    let trailingText = ''
    while (/[.,!?;:)\]}]$/.test(urlText)) {
      trailingText = urlText.slice(-1) + trailingText
      urlText = urlText.slice(0, -1)
    }

    if (urlText) {
      parts.push({
        text: urlText,
        href: /^https?:\/\//i.test(urlText) ? urlText : `https://${urlText}`
      })
    }
    if (trailingText) {
      parts.push({ text: trailingText })
    }

    lastIndex = match.index + match[0].length
  }

  if (lastIndex < text.length) {
    parts.push(...splitTimestamps(text.slice(lastIndex), duration))
  }

  return parts.length ? parts : [{ text }]
}

const playlistQueueVideos = computed(() => {
  if (!playlistVideos.value.length) return []

  if (isPlaylistQueueExpanded.value || playlistVideos.value.length <= 3) {
    return playlistVideos.value.map((video: any, index: number) => ({ video, index }))
  }

  const start = Math.max(0, currentVideoIndex.value - 1)
  const end = Math.min(playlistVideos.value.length, currentVideoIndex.value + 2)

  return playlistVideos.value.slice(start, end).map((video: any, offset: number) => ({
    video,
    index: start + offset
  }))
})

const isQueuePlayback = computed(() => isPlayingFromPlaylist.value || isPlayingFromSeries.value)
const hasNextQueueVideo = computed(() => isQueuePlayback.value && currentVideoIndex.value < playlistVideos.value.length - 1)
const queueHeading = computed(() => isPlayingFromSeries.value ? 'Playing series' : t('playlists.playingFrom'))
const queueSourceLink = computed(() => {
  if (isPlayingFromSeries.value) return localePath('/gilflix/series')
  return localePath(`/playlists/${currentPlaylistId.value}`)
})
// Only the feature itself gets the rating card, never its trailer.
const playingContentRating = computed(() => {
  if (currentMovie.value && currentMovie.value.video_id === id) return currentMovie.value.content_rating || null
  if (currentSeries.value && currentSeriesEpisode.value) return currentSeries.value.content_rating || null
  return null
})

const playingContentWarning = computed<'' | 'movie' | 'episode'>(() => {
  if (currentMovie.value && currentMovie.value.video_id === id) return currentMovie.value.content_warning ? 'movie' : ''
  if (currentSeriesEpisode.value?.content_warning) return 'episode'
  return ''
})

const currentSeriesEpisode = computed(() => {
  if (!isPlayingFromSeries.value) return null
  return playlistVideos.value[currentVideoIndex.value] || null
})
const canSuggestIntro = computed(() => Boolean(isLoggedIn.value && !isClipVideo.value && currentSeriesEpisode.value?.series_episode_id))
const hasOverflowActions = computed(() => canSuggestIntro.value)
const currentEpisodeLabel = computed(() => {
  const episode = currentSeriesEpisode.value
  if (!episode) return ''
  return `Season ${episode.season_number} | Episode ${episode.episode_number}`
})
const getTrailerSeriesPosterUrl = (posterUrl: string) => {
  return resolveMediaUrl(posterUrl, '/videos/placeholder-thumbnail.jpg')
}

const watchProgressPercent = (progress: any) => {
  const position = Number(progress?.position_seconds || 0)
  const duration = Number(progress?.duration_seconds || 0)
  if (progress?.completed || !Number.isFinite(position) || !Number.isFinite(duration) || duration <= 0) return 0
  if (position <= 5 || position / duration >= 0.9) return 0
  return Math.min(100, Math.max(0, (position / duration) * 100))
}

const videoProgressPercent = (videoId: string) => watchProgressPercent(watchProgressByVideoId.value[videoId])

const loadProgressForVideos = async (videoIds: string[]) => {
  if (!isLoggedIn.value) return
  const missingIds = [...new Set((videoIds || []).filter((videoId) => videoId && !watchProgressByVideoId.value[videoId]))]
  if (!missingIds.length) return
  try {
    const data = await getWatchProgressMap(missingIds)
    watchProgressByVideoId.value = {
      ...watchProgressByVideoId.value,
      ...(data?.progress || {}),
    }
  } catch (err) {
    console.error('Failed to load watch progress:', err)
  }
}
const startClipMode = async () => {
  if (!canCreateClip.value) return
  clipError.value = ''
  isClipMode.value = true
  await nextTick()
  clipEditorRef.value?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
}

const cancelClipMode = () => {
  isClipMode.value = false
  clipError.value = ''
}

const publishClip = async (payload: { startSeconds: number, endSeconds: number, title: string }) => {
  if (!isLoggedIn.value || !canCreateClip.value) return
  clipError.value = ''
  isPublishingClip.value = true
  try {
    const isPersonalAccount = activeAccount.value === 'personal' || activeAccount.value === userId.value
    const channelId = isPersonalAccount ? personalAccountSelectedChannel.value : activeAccount.value
    const res = await createVideoClip(id, {
      startSeconds: payload.startSeconds,
      endSeconds: payload.endSeconds,
      title: payload.title,
      channelId,
    })
    isClipMode.value = false
    if (res?.id) {
      await navigateTo(localePath(`/video/${res.id}`))
    }
  } catch (err: any) {
    clipError.value = err?.response?.data?.error || err?.message || t('video.clip.publishFailed')
  } finally {
    isPublishingClip.value = false
  }
}

const loadClipsOfThisVideo = async () => {
  if (isClipVideo.value) return
  try {
    clipsOfThisVideo.value = await getVideoClips(id)
  } catch (err) {
    console.error('Failed to load video clips:', err)
    clipsOfThisVideo.value = []
  }
}

const queueVideoLink = (videoId: string, index: number) => {
  if (isPlayingFromSeries.value) {
    return localePath(`/video/${videoId}?series_id=${currentPlaylistId.value}&index=${index}`)
  }
  return localePath(`/video/${videoId}?playlist_id=${currentPlaylistId.value}&index=${index}`)
}

const commentsById = computed(() => {
  const map: Record<string, any> = {}

  const visit = (items: any[]) => {
    for (const item of items || []) {
      map[item.id] = item
      if (item.replies?.length) visit(item.replies)
    }
  }

  visit(comments.value || [])
  return map
})

const targetCommentId = computed(() => {
  const raw = route.query.comment
  if (Array.isArray(raw)) {
    return (raw[0] || '').trim()
  }
  return typeof raw === 'string' ? raw.trim() : ''
})

const desktopCarouselContainer = ref<HTMLElement | null>(null)

const scrollCarousel = (direction: 'left' | 'right', containerRef: typeof carouselContainer = carouselContainer) => {
  if (!containerRef.value) return
  const scrollAmount = 300
  const newScroll = containerRef.value.scrollLeft + (direction === 'left' ? -scrollAmount : scrollAmount)
  containerRef.value.scrollTo({ left: newScroll, behavior: 'smooth' })
}

const loadChannelsForAccount = () => {
  const storedChannels = localStorage.getItem('user_channels')
  if (storedChannels) {
    try {
      userChannels.value = JSON.parse(storedChannels)
      console.log('Loaded channels:', userChannels.value.map(c => c.id))
      
      if (!personalAccountSelectedChannel.value && userChannels.value.length > 0) {
        personalAccountSelectedChannel.value = userChannels.value[0].id
      } else if (personalAccountSelectedChannel.value && !userChannels.value.find(ch => ch.id === personalAccountSelectedChannel.value)) {
        personalAccountSelectedChannel.value = userChannels.value.length > 0 ? userChannels.value[0].id : ''
      }
    } catch (e) {
      console.error('Failed to parse channels:', e)
      userChannels.value = []
      personalAccountSelectedChannel.value = ''
    }
  } else {
    userChannels.value = []
    personalAccountSelectedChannel.value = ''
  }
}

const syncActiveAccountFromStorage = async () => {
  const storedActiveAccount = localStorage.getItem('active_account') || 'personal'
  const storedAccountName = localStorage.getItem('active_account_name')
  
  if (storedActiveAccount !== activeAccount.value) {
    console.log('Account changed from', activeAccount.value, 'to', storedActiveAccount)
    activeAccount.value = storedActiveAccount
    activeChannelName.value = storedAccountName || 'Channel'
    
    loadChannelsForAccount()
    
    if (isLoggedIn.value) {
      try {
        const isPersonalAccount = activeAccount.value === 'personal' || activeAccount.value === userId.value
        const likeChannelId = isPersonalAccount ? userId.value : activeAccount.value
        if (likeChannelId) {
          const likeData = await checkIfLiked(id, likeChannelId)
          isLiked.value = likeData.liked
          isDisliked.value = Boolean(likeData.disliked)
          console.log('Re-checked like status after account sync:', { isPersonalAccount, likeChannelId, isLiked: isLiked.value })
        }
      } catch (err) {
        console.error('Failed to re-check like status:', err)
      }
    }
  }
}

watch([() => activeAccount.value, () => personalAccountSelectedChannel.value], () => {
  const isPersonalAccount = activeAccount.value === 'personal' || activeAccount.value === userId.value
  const channelId = isPersonalAccount ? personalAccountSelectedChannel.value : activeAccount.value
  const channel = userChannels.value.find(ch => ch.id === channelId)
  if (channel) {
    selectedChannelName.value = channel.name
  } else {
    selectedChannelName.value = activeChannelName.value
  }
})

console.log('Loading video ID:', id)
// The geel-redirect middleware already fetched this video.
const prefetchedVideo = useState<any>(`video-prefetch-${id}`)
const { data: video, error: videoLoadError } = await useAsyncData(`video-${id}`, () => {
  const prefetched = prefetchedVideo.value
  prefetchedVideo.value = null
  return prefetched ? Promise.resolve(prefetched) : getVideo(id)
})
// GilFlix/Music videos come back without a playback path for guests. The
// server renders without the viewer's session, so signed-in viewers refetch
// here; guests get the sign-in panel instead of the player.
const accountCheckDone = ref(false)
const playbackNeedsAccount = computed(() => Boolean(video.value?.sign_in_required))
const signInLink = computed(() => localePath(`/login?redirect=${encodeURIComponent(route.fullPath)}`))
onMounted(async () => {
  if (video.value?.sign_in_required && localStorage.getItem('session_token')) {
    try {
      const fresh = await getVideo(id)
      if (fresh) video.value = fresh
    } catch (err) {
      console.error('Failed to reload video with session:', err)
    }
  }
  accountCheckDone.value = true
})

// Removed or under-review videos 404 for everyone but their owner (and
// admins). The server renders without the viewer's session, so the client
// asks again: the owner gets the video, others learn why it is gone.
const moderationUnavailableReason = ref('')
const videoRecoveredForOwner = ref(false)
const videoNotFound = computed(() => {
  if (videoRecoveredForOwner.value) return false
  const loadError = videoLoadError.value as any
  const status = Number(loadError?.statusCode || loadError?.response?.status || 0)
  return status === 404 || (!video.value && Boolean(videoLoadError.value))
})
onMounted(async () => {
  if (!videoNotFound.value) return
  try {
    const fresh = await getVideo(id)
    if (fresh) {
      video.value = fresh
      videoRecoveredForOwner.value = true
    }
  } catch (err: any) {
    const reason = err?.response?.data?.reason
    if (reason === 'removed' || reason === 'under_review') moderationUnavailableReason.value = reason
  }
})
const musicCreditsRail = ref<HTMLElement | null>(null)
function scrollMusicCredits(direction: number) {
  const rail = musicCreditsRail.value
  if (rail) rail.scrollBy({ left: direction * Math.max(rail.clientWidth * 0.8, 240), behavior: 'smooth' })
}
const ownerModerationBanners = computed(() => {
  const labels = Array.isArray(video.value?.moderation) ? video.value.moderation : []
  return labels
    // Music notices have no banner: the "Music in this video" card already covers them.
    .filter((label: any) => label.kind !== 'music_notice' && (label.state === 'under_review' || label.state === 'active'))
    .map((label: any) => {
      if (label.state === 'under_review') {
        return { caseId: label.case_id, text: t('moderation.watch.ownerReview'), class: 'border-amber-400/30 bg-amber-500/10 text-amber-100' }
      }
      const removed = video.value?.status === 'removed'
      return {
        caseId: label.case_id,
        text: removed ? t('moderation.watch.ownerRemoved') : t('moderation.notifications.warning'),
        class: 'border-red-400/30 bg-red-500/10 text-red-100',
      }
    })
})
const canAutoplayWatchVideo = computed(() => !video.value?.explicit || explicitWarningAccepted.value)

if (import.meta.server && videoNotFound.value) {
  setResponseStatus(404)
}

const videoDescriptionText = computed(() => normalizeVideoDescription(video.value?.description))
const descriptionBlocks = computed(() => videoDescriptionText.value
  .split(/\n{2,}/)
  .map((block) => block.trim())
  .filter(Boolean)
  .map((block) => linkifyDescriptionText(block))
)
const descriptionIsLong = computed(() => {
  const description = videoDescriptionText.value
  return description.length > 320 || description.split('\n').length > 5
})
const mediaRegistryTitle = computed(() => {
  const episode = isPlayingFromSeries.value ? playlistVideos.value[currentVideoIndex.value] : null
  const episodeTitle = String(episode?.title || '').trim()
  if (episodeTitle) return episodeTitle

  const movieTitle = String(currentMovie.value?.title || '').trim()
  if (movieTitle) return movieTitle

  return ''
})
const watchDisplayTitle = computed(() => mediaRegistryTitle.value || video.value?.title || '')

// Movies and series show their title logo instead of the text title; an
// episode adds its season, number and title underneath.
const watchTitleLogo = computed(() => {
  if (isPlayingFromSeries.value && currentSeries.value) return titleLogoUrl(currentSeries.value.logos, locale.value)
  if (currentMovie.value && currentMovie.value.video_id === id) return titleLogoUrl(currentMovie.value.logos, locale.value)
  return ''
})
const watchLogoTitle = computed(() => (isPlayingFromSeries.value && currentSeries.value?.title) || currentMovie.value?.title || watchDisplayTitle.value)
const watchEpisode = computed(() => (isPlayingFromSeries.value ? playlistVideos.value[currentVideoIndex.value] || null : null))

if (video.value) {
  const siteUrl = import.meta.server
    ? (() => { const headers = useRequestHeaders(['host', 'x-forwarded-proto']); return `${headers['x-forwarded-proto'] || 'http'}://${headers.host || 'localhost:3000'}`; })()
    : typeof window !== 'undefined' ? window.location.origin : 'http://localhost:3000'
  
  useMetaTags({
    title: watchDisplayTitle.value,
    description: video.value.description,
    image: video.value.thumbnail_url ? `${siteUrl}${video.value.thumbnail_url}` : undefined,
    url: `${siteUrl}/video/${id}`
  })
}

watch(() => video.value?.id, () => {
  isDescriptionExpanded.value = false
})

watch(() => video.value, (newVideo) => {
  if (newVideo && newVideo.likes !== undefined) {
    likes.value = newVideo.likes
  }
  if (newVideo && newVideo.dislikes !== undefined) {
    dislikes.value = newVideo.dislikes
  }
}, { deep: true, immediate: true })

watch([() => activeAccount.value], async () => {
  if (!isLoggedIn.value) return
  
  try {
    const isPersonalAccount = activeAccount.value === 'personal' || activeAccount.value === userId.value
    const likeChannelId = isPersonalAccount ? userId.value : activeAccount.value
    
    console.log('Checking like status:', { isPersonalAccount, likeChannelId, activeAccount: activeAccount.value })
    
    if (likeChannelId) {
      const likeData = await checkIfLiked(id, likeChannelId)
      isLiked.value = likeData.liked
          isDisliked.value = Boolean(likeData.disliked)
      console.log('Like status updated:', isLiked.value)
    }

    const commentActorId = getCurrentCommentActorID()
    comments.value = await getVideoComments(id, commentActorId || undefined)
    comments.value.reverse()
  } catch (err) {
    console.error('Failed to check like status:', err)
  }
})

const onVideoPlay = async () => {
  if (showExplicitWarning.value) {
    pauseWatchPlayerForExplicitWarning()
    return
  }

  pauseMusicPlayback()

  if (hasCountedView.value) return
  hasCountedView.value = true
  
  try {
    await incrementViews(id)
  } catch (err) {
    console.error('Failed to increment views:', err)
  }
}

const loadWatchResume = async () => {
  resumeStartSeconds.value = 0
  if (linkedStartSeconds.value > 0) {
    resumeStartSeconds.value = linkedStartSeconds.value
    return
  }
  if (!isLoggedIn.value) return
  const startOverQuery = route.query.start_over
  if (startOverQuery === '1' || startOverQuery === 'true') return

  try {
    const data = await getWatchProgress(id)
    const progress = data?.progress
    if (!progress || progress.completed) return

    const position = Number(progress.position_seconds || 0)
    const durationSeconds = Number(progress.duration_seconds || 0)
    if (durationSeconds > 0 && position > 5 && position / durationSeconds < 0.9) {
      resumeStartSeconds.value = position
    }
  } catch (err) {
    console.error('Failed to load watch progress:', err)
  }
}

const handleWatchProgress = async (payload: { currentTime: number, duration: number }) => {
  playerCurrentTime.value = Number(payload.currentTime || 0)
  playerDuration.value = Number(payload.duration || 0)
  if (!isLoggedIn.value) return
  const now = Date.now()
  if (now - lastWatchProgressSaveAt < 10000) return
  if (!payload.duration || payload.duration <= 0) return

  lastWatchProgressSaveAt = now
  try {
    await saveWatchProgress(id, {
      positionSeconds: payload.currentTime,
      durationSeconds: payload.duration,
    })
  } catch (err) {
    console.error('Failed to save watch progress:', err)
  }
}

const handleWatchSeeked = (payload: { currentTime: number }) => {
  playerCurrentTime.value = Number(payload.currentTime || 0)
}

const handleIntroSuggestionProgress = (payload: { currentTime: number, duration: number }) => {
  introSuggestionCurrentTime.value = Number(payload.currentTime || 0)
  introSuggestionDuration.value = Number(payload.duration || 0)
  if (introSuggestionPreviewing.value && introSuggestionCurrentTime.value >= Number(introSuggestionEnd.value || 0)) {
    introSuggestionPlayerRef.value?.pauseAt?.(Number(introSuggestionEnd.value || 0))
    introSuggestionPreviewing.value = false
  }
}

const handleIntroSuggestionSeeked = (payload: { currentTime: number }) => {
  introSuggestionCurrentTime.value = Number(payload.currentTime || 0)
}

const videoSrc = computed(() => {
  const path = video.value?.hls_path
  return resolveMediaUrl(path)
})

const is4K = computed(() => isVideo4K(video.value?.width))
const isPlayingHDR = ref(false)
// Alternate versions (IMAX) of the movie this video belongs to.
const movieVersions = computed(() => {
  const movie = currentMovie.value
  if (!movie || movie.video_id !== id || !Array.isArray(movie.versions)) return []
  return movie.versions
    .filter((version: any) => version?.kind && version?.hls_path)
    .map((version: any) => ({ kind: String(version.kind), label: String(version.label || version.kind), src: resolveMediaUrl(version.hls_path) }))
})
const playingVersion = ref('')
const playingVersionLabel = computed(() => movieVersions.value.find((version: { kind: string }) => version.kind === playingVersion.value)?.label || '')
const is8K = computed(() => isVideo8K(video.value?.width))

const pauseWatchPlayerForExplicitWarning = () => {
  videoPlayerRef.value?.pauseAt?.()
}

const updateSidebarVisibility = () => {
  showSidebar.value = typeof window !== 'undefined' && window.innerWidth >= 1024
}

onMounted(async () => {
  isMobileWatchDevice.value = isMobileUserAgent(navigator.userAgent, navigator.maxTouchPoints)
  updateSidebarVisibility()
  window.addEventListener('resize', updateSidebarVisibility)
  
  const hideExplicitWarnings = localStorage.getItem('hide_explicit_warnings') === 'true'
  
  if (video.value?.explicit && !hideExplicitWarnings && !explicitSeriesAccepted()) {
    showExplicitWarning.value = true
    explicitWarningAccepted.value = false
    await nextTick()
    pauseWatchPlayerForExplicitWarning()
  } else {
    explicitWarningAccepted.value = true
  }
  
  const storedUserId = localStorage.getItem('user_id')
  userId.value = storedUserId || ''
  isLoggedIn.value = !!storedUserId
  
  if (isLoggedIn.value && !localStorage.getItem('active_account')) {
    localStorage.setItem('active_account', userId.value)
    localStorage.setItem('active_account_name', 'Personal')
  }
  
  syncActiveAccountFromStorage()
  void loadChannelSubscription()
  await loadWatchResume()
  // No intro when resuming partway through or arriving via a manual
  // "next episode" click.
  playbackIntroSuppressed.value = resumeStartSeconds.value > 0 || consumePlaybackIntroSkip(id)
  playbackIntroReady.value = true

  // Check if playing from playlist
  const seriesId = route.query.series_id
  const playlistId = route.query.playlist_id
  const playlistIndex = route.query.index
  if (seriesId && typeof seriesId === 'string') {
    isPlayingFromSeries.value = true
    currentPlaylistId.value = seriesId
    await loadSeries(seriesId)
    if (playlistIndex && typeof playlistIndex === 'string') {
      const indexNum = parseInt(playlistIndex, 10)
      if (!isNaN(indexNum) && indexNum >= 0 && indexNum < playlistVideos.value.length) {
        currentVideoIndex.value = indexNum
      }
    }
  } else if (playlistId && typeof playlistId === 'string') {
    isPlayingFromPlaylist.value = true
    currentPlaylistId.value = playlistId
    await loadPlaylist(playlistId)
    // Use the index from URL if provided, otherwise search for current video
    if (playlistIndex && typeof playlistIndex === 'string') {
      const indexNum = parseInt(playlistIndex, 10)
      if (!isNaN(indexNum) && indexNum >= 0 && indexNum < playlistVideos.value.length) {
        currentVideoIndex.value = indexNum
      }
    }
  } else {
    await loadSeriesContextForVideo()
    if (!isPlayingFromSeries.value) {
      await loadMovieContextForVideo()
    }
  }

  if (!isPlayingFromSeries.value) {
    await loadTrailerContextForVideo()
  }
  await loadMusicContextForVideo()

  try {
    const commentActorId = getCurrentCommentActorID()
    comments.value = await getVideoComments(id, commentActorId || undefined)
    comments.value.reverse()
  } catch (err) {
    console.error('Failed to load comments:', err)
  }

  // Check like status if logged in
  if (isLoggedIn.value) {
    try {
      const isPersonalAccount = activeAccount.value === 'personal' || activeAccount.value === userId.value
      const likeChannelId = isPersonalAccount ? userId.value : activeAccount.value
      if (likeChannelId) {
        const likeData = await checkIfLiked(id, likeChannelId)
        isLiked.value = likeData.liked
          isDisliked.value = Boolean(likeData.disliked)
      }
    } catch (err) {
      console.error('Failed to check like status:', err)
    }
  }

  // Always load related videos so mobile can still surface recommendations during playlist playback
  try {
    const [videos, media] = await Promise.all([
      getRelatedVideos(id, 10),
      getRelatedMedia(id, 4).catch(() => []),
    ])
    relatedVideos.value = videos
    relatedMedia.value = Array.isArray(media) ? media : []
    void loadProgressForVideos(relatedVideos.value.map((relatedVideo: any) => relatedVideo.id))
  } catch (err) {
    console.error('Failed to load related videos:', err)
  }

  await loadClipsOfThisVideo()

  const handleStorageChange = (e: StorageEvent) => {
    if (e.key === 'active_account' || e.key === 'active_account_name' || e.key === 'user_channels') {
      syncActiveAccountFromStorage()
    }
  }
  
  const handleVisibilityChange = () => {
    if (!document.hidden) {
      syncActiveAccountFromStorage()
    }
  }
  
  const accountCheckInterval = setInterval(() => {
    syncActiveAccountFromStorage()
  }, 300)
  
  window.addEventListener('storage', handleStorageChange)
  document.addEventListener('visibilitychange', handleVisibilityChange)
  
  // Cleanup listeners on unmount
  onUnmounted(() => {
    window.removeEventListener('storage', handleStorageChange)
    document.removeEventListener('visibilitychange', handleVisibilityChange)
    window.removeEventListener('resize', updateSidebarVisibility)
    clearInterval(accountCheckInterval)
    stopClipDrag()
  })
})

// Get channel avatar URL with proper path construction
const getChannelAvatarUrl = (channelId: string): string => {
  const channel = userChannels.value.find(ch => ch.id === channelId)
  if (!channel?.avatar_url || !channel.avatar_url.trim()) return ''
  return resolveAvatarUrl(channel.avatar_url)
}

// Get comment avatar URL
const getCommentAvatarUrl = (avatarUrl: string): string => {
  if (!avatarUrl || !avatarUrl.trim()) return ''
  return resolveAvatarUrl(avatarUrl)
}

function navigateToChannel(channelId: string) {
  navigateTo(`/channel/${channelId}`)
}

// Clear when user logs out
watch(() => isLoggedIn.value, (loggedIn) => {
  if (!loggedIn) {
    console.log('User logged out')
    userId.value = ''
    personalAccountSelectedChannel.value = ''
    selectedChannelName.value = ''
    isLiked.value = false
    isDisliked.value = false
  }
})

const toggleLike = async () => {
  if (!isLoggedIn.value) {
    console.log('Must be logged in to like')
    return
  }

  const isPersonalAccount = activeAccount.value === 'personal' || activeAccount.value === userId.value
  // For personal account, use userId directly. For channel accounts, use the channel ID
  const likeChannelId = isPersonalAccount ? userId.value : activeAccount.value
  
  if (!likeChannelId) {
    console.log('No user/channel ID for liking')
    return
  }

  isToggglingLike.value = true
  try {
    if (isLiked.value) {
      // Unlike
      await unlikeVideo(id, likeChannelId)
      isLiked.value = false
      likes.value = Math.max(0, likes.value - 1)
      console.log('Video unliked')
    } else {
      // Like (removes a dislike)
      const state = await likeVideo(id, likeChannelId)
      isLiked.value = true
      likes.value = typeof state?.likes === 'number' ? state.likes : likes.value + 1
      if (typeof state?.dislikes === 'number') dislikes.value = state.dislikes
      isDisliked.value = false
      console.log('Video liked')
    }
  } catch (err) {
    console.error('Failed to toggle like:', err)
  } finally {
    isToggglingLike.value = false
  }
}

const toggleDislike = async () => {
  if (!isLoggedIn.value) return
  const isPersonalAccount = activeAccount.value === 'personal' || activeAccount.value === userId.value
  const reactionChannelId = isPersonalAccount ? userId.value : activeAccount.value
  if (!reactionChannelId) return
  isToggglingLike.value = true
  try {
    const state = isDisliked.value ? await undislikeVideo(id, reactionChannelId) : await dislikeVideo(id, reactionChannelId)
    likes.value = state.likes
    dislikes.value = state.dislikes
    isLiked.value = state.liked
    isDisliked.value = state.disliked
  } catch (err) {
    console.error('Failed to toggle dislike:', err)
  } finally {
    isToggglingLike.value = false
  }
}

const shareCopied = ref(false)

const shareButtonText = computed(() => shareCopied.value ? t('video.shareCopied') : t('video.share'))

const shareVideo = async () => {
  try {
    const origin = typeof window !== 'undefined' ? window.location.origin : 'https://giltube.gilservers.com'
    const sharePath = localePath(`/video/${id}`)
    const url = `${origin}${sharePath}`
    if (import.meta.client && navigator.share) {
      await navigator.share({ title: watchDisplayTitle.value || 'GilTube', url })
    } else if (import.meta.client && navigator.clipboard) {
      await navigator.clipboard.writeText(url)
      shareCopied.value = true
      setTimeout(() => (shareCopied.value = false), 2000)
    }
  } catch (err) {
    console.error('Share failed:', err)
  }
}

const openIntroSuggestionDialog = () => {
  if (!canSuggestIntro.value) return
  const existingStart = Number(currentSeriesEpisode.value?.intro_start_seconds || 0)
  const existingEnd = Number(currentSeriesEpisode.value?.intro_end_seconds || 0)
  const playbackState = videoPlayerRef.value?.getPlaybackState?.()
  const current = Number(playbackState?.currentTime || playerCurrentTime.value || 0)

  introSuggestionStart.value = existingEnd > existingStart ? existingStart : Math.max(0, Number(current.toFixed(1)))
  introSuggestionEnd.value = existingEnd > existingStart ? existingEnd : Math.max(introSuggestionStart.value + 1, Number((introSuggestionStart.value + 90).toFixed(1)))
  introSuggestionInitialTime.value = introSuggestionStart.value || Math.max(0, Number(current.toFixed(1)))
  introSuggestionCurrentTime.value = introSuggestionInitialTime.value
  introSuggestionDuration.value = Number(playbackState?.duration || playerDuration.value || 0)
  introSuggestionPlayerKey.value = `${id}-${Date.now()}`
  introSuggestionNote.value = ''
  introSuggestionError.value = ''
  introSuggestionSuccess.value = ''
  introSuggestionPreviewing.value = false
  showVideoActionMenu.value = false
  videoPlayerRef.value?.pauseAt?.(current)
  showIntroSuggestionDialog.value = true
}

const closeIntroSuggestionDialog = () => {
  showIntroSuggestionDialog.value = false
  introSuggestionSubmitting.value = false
  introSuggestionPreviewing.value = false
  introSuggestionPlayerRef.value?.pauseAt?.()
}

const setIntroSuggestionPoint = (point: 'start' | 'end') => {
  const playbackState = introSuggestionPlayerRef.value?.getPlaybackState?.()
  const value = Math.max(0, Number((Number(playbackState?.currentTime || introSuggestionCurrentTime.value || 0)).toFixed(2)))

  if (point === 'start') {
    introSuggestionStart.value = value
    if (introSuggestionEnd.value < value) {
      introSuggestionEnd.value = value
    }
    return
  }

  introSuggestionEnd.value = value
  if (introSuggestionStart.value > value) {
    introSuggestionStart.value = value
  }
}

const previewIntroSuggestionRange = async () => {
  if (!canPreviewIntroSuggestion.value) {
    introSuggestionError.value = t('video.introSuggestion.invalidTiming')
    return
  }
  introSuggestionError.value = ''
  introSuggestionPreviewing.value = true
  try {
    await introSuggestionPlayerRef.value?.playFrom?.(Number(introSuggestionStart.value || 0))
  } catch {
    introSuggestionPreviewing.value = false
  }
}

const submitIntroSuggestion = async () => {
  if (!canSuggestIntro.value || introSuggestionSubmitting.value) return
  introSuggestionError.value = ''
  introSuggestionSuccess.value = ''

  const start = Number(introSuggestionStart.value)
  const end = Number(introSuggestionEnd.value)
  if (!Number.isFinite(start) || !Number.isFinite(end) || start < 0 || end <= start) {
    introSuggestionError.value = t('video.introSuggestion.invalidTiming')
    return
  }

  introSuggestionSubmitting.value = true
  try {
    await suggestSeriesEpisodeIntro(id, {
      introStartSeconds: start,
      introEndSeconds: end,
      note: introSuggestionNote.value,
    })
    introSuggestionSuccess.value = t('video.introSuggestion.saved')
    setTimeout(() => {
      if (introSuggestionSuccess.value) closeIntroSuggestionDialog()
    }, 900)
  } catch (err: any) {
    introSuggestionError.value = err?.response?.data?.error || err?.message || t('video.introSuggestion.saveError')
  } finally {
    introSuggestionSubmitting.value = false
  }
}

const safeDownloadName = (name: string) => {
  const cleaned = String(name || 'giltube-video')
    .replace(/[\\/:*?"<>|]+/g, '-')
    .replace(/\s+/g, ' ')
    .trim()
  return cleaned || 'giltube-video'
}

const downloadCurrentVideo = async () => {
  if (!video.value || isDownloadingVideo.value) return

  isDownloadingVideo.value = true
  downloadStatus.value = 'Preparing download...'
  try {
    const blob = await downloadVideoService(id, 'best', (status) => {
      downloadStatus.value = status
    })
    const url = window.URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `${safeDownloadName(watchDisplayTitle.value || 'giltube-video')}.mp4`
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    window.URL.revokeObjectURL(url)
    downloadStatus.value = ''
  } catch (err: any) {
    console.error('Failed to download video:', err)
    downloadStatus.value = err?.message || 'Download failed'
    setTimeout(() => {
      if (!isDownloadingVideo.value) downloadStatus.value = ''
    }, 4000)
  } finally {
    isDownloadingVideo.value = false
  }
}

const activeWatchPartyChannelId = () => {
  const isPersonalAccount = activeAccount.value === 'personal' || activeAccount.value === userId.value
  return isPersonalAccount ? personalAccountSelectedChannel.value : activeAccount.value
}

const startWatchParty = async () => {
  if (isClipVideo.value) return

  if (!isLoggedIn.value) {
    await router.push(localePath('/login'))
    return
  }

  creatingWatchParty.value = true
  watchPartyError.value = ''

  try {
    const party = await createWatchParty({
      videoId: id,
      visibility: watchPartyVisibility.value,
      title: watchDisplayTitle.value || '',
      channelId: activeWatchPartyChannelId(),
      partyType: watchPartyType.value,
    })

    showWatchPartyDialog.value = false

    if (typeof window !== 'undefined') {
      localStorage.setItem('giltube:active-watch-party', JSON.stringify({
        id: party.id,
        title: watchDisplayTitle.value || t('watchParty.titleFallback'),
      }))
      window.dispatchEvent(new Event('giltube:watch-party-updated'))
    }

    await router.push(localePath(`/watch-party/${party.id}?room=1`))
  } catch (err: any) {
    watchPartyError.value = err?.response?.data?.error || err?.message || t('watchParty.errors.startFailed')
  } finally {
    creatingWatchParty.value = false
  }
}

const handleGiphySelect = (gif: GiphyGif) => {
  newCommentText.value = insertGiphyIntoComment(newCommentText.value, gif.images.downsized.url, gif.title)
}

const postComment = async () => {
  // Determine which channel to comment as
  const isPersonalAccount = activeAccount.value === 'personal' || activeAccount.value === userId.value
  const commentChannelId = isPersonalAccount ? personalAccountSelectedChannel.value : activeAccount.value
  
  if (!newCommentText.value.trim() || !isLoggedIn.value || !commentChannelId) {
    return
  }

  isPostingComment.value = true
  try {
    await apiPostComment(id, commentChannelId, newCommentText.value)
    newCommentText.value = ''
    
    // Reload comments
    comments.value = await getVideoComments(id, commentChannelId)
    comments.value.reverse()
  } catch (err) {
    console.error('Failed to post comment:', err)
  } finally {
    isPostingComment.value = false
  }
}

const postReply = async (parentCommentId: string, text: string) => {
  const isPersonalAccount = activeAccount.value === 'personal' || activeAccount.value === userId.value
  const commentChannelId = isPersonalAccount ? personalAccountSelectedChannel.value : activeAccount.value

  if (!isLoggedIn.value || !commentChannelId || !text) {
    return
  }

  postingReplyForCommentId.value[parentCommentId] = true
  try {
    await apiPostComment(id, commentChannelId, text, parentCommentId)
    comments.value = await getVideoComments(id, commentChannelId)
    comments.value.reverse()
  } catch (err) {
    console.error('Failed to post reply:', err)
  } finally {
    postingReplyForCommentId.value[parentCommentId] = false
  }
}

const getCurrentCommentActorID = () => {
  if (!isLoggedIn.value) return ''
  const isPersonalAccount = activeAccount.value === 'personal' || activeAccount.value === userId.value
  return isPersonalAccount ? personalAccountSelectedChannel.value : activeAccount.value
}

// Check if logged-in user owns a comment
const isCommentOwner = (comment: any) => {
  if (!isLoggedIn.value) return false

  const currentAccountId = getCurrentCommentActorID()

  return comment.channel.id === currentAccountId
}

// Delete a comment
const deleteUserComment = async (commentId: string) => {
  const findInThread = (items: any[], idToFind: string): any => {
    for (const item of items) {
      if (item.id === idToFind) return item
      if (item.replies?.length) {
        const found = findInThread(item.replies, idToFind)
        if (found) return found
      }
    }
    return null
  }

  const targetComment = findInThread(comments.value, commentId)
  if (!targetComment || !isCommentOwner(targetComment)) {
    return
  }
  
  if (!confirm('Are you sure you want to delete this comment?')) {
    return
  }
  
  try {
    await deleteComment(commentId)
    const commentActorId = getCurrentCommentActorID()
    comments.value = await getVideoComments(id, commentActorId || undefined)
    comments.value.reverse()
  } catch (err) {
    console.error('Failed to delete comment:', err)
    errorMessage.value = 'Failed to delete comment'
    showErrorDialog.value = true
  }
}

const updateCommentLikeInTree = (items: any[], commentId: string, nextLiked: boolean, nextLikes: number): boolean => {
  for (const item of items) {
    if (item.id === commentId) {
      item.liked_by_actor = nextLiked
      item.likes_count = nextLikes
      return true
    }
    if (Array.isArray(item.replies) && updateCommentLikeInTree(item.replies, commentId, nextLiked, nextLikes)) {
      return true
    }
  }
  return false
}

const toggleCommentLike = async (commentId: string, nextLiked: boolean) => {
  const actorId = getCurrentCommentActorID()
  if (!isLoggedIn.value || !actorId) return

  togglingCommentLikeMap.value[commentId] = true
  try {
    const res = nextLiked ? await likeComment(commentId, actorId) : await unlikeComment(commentId, actorId)
    const nextLikes = typeof res?.likes === 'number' ? res.likes : 0
    updateCommentLikeInTree(comments.value, commentId, !!res?.liked, nextLikes)
  } catch (err) {
    console.error('Failed to toggle comment like:', err)
  } finally {
    togglingCommentLikeMap.value[commentId] = false
  }
}

const jumpToComment = async (commentId: string) => {
  if (!import.meta.client || !commentId) return
  highlightedCommentId.value = commentId

  for (let attempt = 0; attempt < 10; attempt++) {
    await nextTick()
    const el = document.getElementById(`comment-${commentId}`) as HTMLElement | null
    if (el && (el.offsetParent !== null || el.getClientRects().length > 0)) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' })
      break
    }
    await new Promise(resolve => setTimeout(resolve, 120))
  }

  window.setTimeout(() => {
    if (highlightedCommentId.value === commentId) {
      highlightedCommentId.value = ''
    }
  }, 1800)
}

watch(targetCommentId, async (newID) => {
  pendingJumpCommentID.value = newID
  if (!import.meta.client) return
  if (newID) {
    await jumpToComment(newID)
  }
}, { immediate: true })

watch(() => commentsById.value[pendingJumpCommentID.value], async (found) => {
  if (!import.meta.client) return
  if (!pendingJumpCommentID.value || !found) return
  const targetID = pendingJumpCommentID.value
  pendingJumpCommentID.value = ''
  await jumpToComment(targetID)
}, { immediate: true })

watch(showExplicitWarning, async (visible) => {
  if (!visible) return
  explicitWarningAccepted.value = false
  await nextTick()
  pauseWatchPlayerForExplicitWarning()
})

// Confirming once covers the rest of an 18+ series for this browser session,
// so binge-watching does not stop at every episode.
const explicitSeriesKey = () => {
  const seriesId = typeof route.query.series_id === 'string' ? route.query.series_id : ''
  return seriesId ? `giltube_explicit_ok_series_${seriesId}` : ''
}

const explicitSeriesAccepted = () => {
  const key = explicitSeriesKey()
  if (!key) return false
  try {
    return sessionStorage.getItem(key) === 'true'
  } catch {
    return false
  }
}

// Handle explicit warning
const continueToVideo = async () => {
  if (neverShowExplicitWarningAgain.value) {
    localStorage.setItem('hide_explicit_warnings', 'true')
  }
  const seriesKey = explicitSeriesKey()
  if (seriesKey) {
    try {
      sessionStorage.setItem(seriesKey, 'true')
    } catch {}
  }
  explicitWarningAccepted.value = true
  showExplicitWarning.value = false
  await nextTick()
  await videoPlayerRef.value?.playFrom?.()
}

const goBackHome = async () => {
  await navigateTo(localePath('/'))
}

// Playlist methods
const handlePlaylistSelect = async (playlistId: string) => {
  const userID = localStorage.getItem('user_id')
  if (!userID) return

  try {
    const response = await fetch(`/api/v1/playlists/${playlistId}/videos`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-User-ID': userID
      },
      body: JSON.stringify({ video_id: id })
    })

    if (response.ok) {
      // Show success message
      errorMessage.value = t('playlists.addedToPlaylist') || 'Added to playlist'
      showErrorDialog.value = false
      showAddToPlaylist.value = false
      // Could show a toast notification here
    }
  } catch (error) {
    console.error('Failed to add video to playlist:', error)
    errorMessage.value = t('playlists.failedToAddToPlaylist') || 'Failed to add to playlist'
    showErrorDialog.value = true
  }
}

const handleCreateNewPlaylist = () => {
  // Close the add to playlist modal
  showAddToPlaylist.value = false
  // Optionally navigate to create playlist page
  navigateTo(localePath('/playlists'))
}

// Load playlist for playback mode
const loadPlaylist = async (playlistId: string) => {
  try {
    const response = await fetch(`/api/v1/playlists/${playlistId}`)
    if (response.ok) {
      const data = await response.json()
      const playlist = data.playlist || data
      currentPlaylistName.value = playlist.title
      playlistVideos.value = playlist.videos || data.videos || []
      
      // Find the current video index in the playlist
      const index = playlistVideos.value.findIndex(v => v.id === id)
      if (index !== -1) {
        currentVideoIndex.value = index
      }
      console.log('Loaded playlist:', { playlistId, videoCount: playlistVideos.value.length, currentIndex: currentVideoIndex.value })
    }
  } catch (err) {
    console.error('Failed to load playlist:', err)
  }
}

const normalizeSeriesEpisode = (episode: any) => ({
  ...(episode.video || {}),
  id: episode.video_id,
  title: episode.title || episode.video?.title,
  description: episode.synopsis || episode.video?.description,
  thumbnail_url: episode.video?.thumbnail_url,
  season_number: episode.season_number,
  episode_number: episode.episode_number,
  intro_start_seconds: episode.intro_start_seconds,
  intro_end_seconds: episode.intro_end_seconds,
  series_episode_id: episode.id,
  content_warning: Boolean(episode.content_warning),
})

const loadSeries = async (seriesId: string) => {
  try {
    const data = await getSeries(seriesId, { localized: true })
    currentSeries.value = data.series || null
    currentPlaylistName.value = data.series?.title || 'Series'
    playlistVideos.value = (data.episodes || []).map(normalizeSeriesEpisode)

    const index = playlistVideos.value.findIndex(v => v.id === id)
    if (index !== -1) {
      currentVideoIndex.value = index
    }
  } catch (err) {
    console.error('Failed to load series:', err)
  }
}

const loadSeriesContextForVideo = async () => {
  try {
    const data = await getSeriesEpisodeContext(id)
    isPlayingFromSeries.value = true
    currentSeries.value = data.series || null
    currentPlaylistId.value = data.series?.id || ''
    currentPlaylistName.value = data.series?.title || 'Series'
    playlistVideos.value = (data.episodes || []).map(normalizeSeriesEpisode)
    if (typeof data.current_index === 'number' && data.current_index >= 0) {
      currentVideoIndex.value = data.current_index
    }
  } catch (err: any) {
    if (err?.response?.status !== 404) {
      console.error('Failed to load series context:', err)
    }
  }
}

const loadMovieContextForVideo = async () => {
  try {
    const data = await getMovieVideoContext(id)
    currentMovie.value = data.movie || null
  } catch (err: any) {
    if (err?.response?.status !== 404) {
      console.error('Failed to load movie context:', err)
    }
  }
}

const loadMusicContextForVideo = async () => {
  try {
    const data = await getMusicVideoContext(id)
    currentMusicTrack.value = data.track || null
  } catch (err: any) {
    if (err?.response?.status !== 404) {
      console.error('Failed to load music video context:', err)
    }
    currentMusicTrack.value = null
  }
}

const loadTrailerContextForVideo = async () => {
  try {
    const data = await getSeriesTrailerContext(id)
    trailerSeries.value = data.series || null
  } catch (err: any) {
    if (err?.response?.status !== 404) {
      console.error('Failed to load series trailer context:', err)
    }
  }

  try {
    const data = await getMovieTrailerContext(id)
    trailerMovie.value = data.movie || null
  } catch (err: any) {
    if (err?.response?.status !== 404) {
      console.error('Failed to load movie trailer context:', err)
    }
  }
}

// Skip to next video in playlist
const skipToNextVideo = async (manual = false) => {
  if (!isQueuePlayback.value || !currentPlaylistId.value) {
    console.log('Cannot skip: not in queue mode or missing source id')
    return
  }
  
  if (currentVideoIndex.value >= playlistVideos.value.length - 1) {
    console.log('Already at last video')
    return
  }
  
  const nextVideo = playlistVideos.value[currentVideoIndex.value + 1]
  if (nextVideo) {
    console.log('Skipping to next video:', nextVideo.id)
    if (manual) skipPlaybackIntroFor(nextVideo.id)
    await navigateTo(queueVideoLink(nextVideo.id, currentVideoIndex.value + 1))
  }
}

// Autoplay next video when current ends
const handleVideoEnded = async () => {
  console.log('Video ended. isQueuePlayback:', isQueuePlayback.value, 'currentIndex:', currentVideoIndex.value, 'total:', playlistVideos.value.length)
  if (!isQueuePlayback.value) return
  
  if (currentVideoIndex.value < playlistVideos.value.length - 1) {
    await skipToNextVideo()
  }
}
</script>

<style scoped>
.watch-sign-in-gate {
  position: relative;
  display: flex;
  aspect-ratio: 16 / 9;
  width: 100%;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  border-radius: 0.75rem;
  background: rgb(var(--gt-zinc-900));
  color: white;
}

.watch-sign-in-image {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  filter: blur(2px) brightness(0.45);
  transform: scale(1.03);
}

.watch-sign-in-fade {
  position: absolute;
  inset: 0;
  background: radial-gradient(ellipse at center, rgb(0 0 0 / 0.35), rgb(0 0 0 / 0.75));
}

.watch-sign-in-copy {
  position: relative;
  max-width: 28rem;
  padding: 1.5rem;
  text-align: center;
}
.watch-lockup {
  display: flex;
  align-items: center;
  gap: 1.25rem;
  padding-top: 0.4rem;
}

.watch-lockup__logo {
  /* A fixed width: flex layout sizes items from their content, and a
     percentage limit would leave a gap after wide logos. */
  --title-logo-max-width: 17rem;
  --title-logo-max-height: 3.6rem;
  flex: 0 1 auto;
  min-width: 0;
}

.watch-lockup__divider {
  width: 1px;
  align-self: stretch;
  margin-block: 0.2rem;
  flex: none;
}

.watch-lockup__info {
  display: flex;
  min-width: 0;
  flex-direction: column;
  gap: 0.3rem;
}

.watch-lockup__episode {
  display: flex;
  min-width: 0;
  align-items: center;
  gap: 0.6rem;
}

.watch-lockup__badge {
  flex: none;
  border-radius: 0.375rem;
  padding: 0.15rem 0.45rem;
  font-size: 0.72rem;
  font-weight: 700;
  letter-spacing: 0.06em;
}

.watch-lockup__episode-title {
  overflow: hidden;
  font-size: 1.05rem;
  font-weight: 600;
  line-height: 1.3;
  text-overflow: ellipsis;
  white-space: nowrap;
}

/* Phones: the logo on top, then the episode and details. */
@media (max-width: 639px) {
  .watch-lockup {
    flex-direction: column;
    align-items: flex-start;
    gap: 0.55rem;
  }

  .watch-lockup__logo {
    --title-logo-max-width: 13rem;
    --title-logo-max-height: 2.75rem;
  }

  .watch-lockup__divider {
    display: none;
  }

  .watch-lockup__info {
    width: 100%;
  }
}

.music-attribution {
  overflow: hidden;
  border: 1px solid rgb(var(--gt-zinc-800));
  border-radius: 8px;
  background: rgb(var(--gt-zinc-900) / 72%);
}

.music-attribution-heading {
  padding: 14px 16px 10px;
  font-size: 1.1rem;
  font-weight: 700;
  color: rgb(var(--gt-white));
}

.music-attribution-track {
  display: grid;
  grid-template-columns: 88px minmax(0, 1fr) auto;
  align-items: center;
  gap: 16px;
  padding: 0 16px 14px;
}

.music-attribution-cover {
  display: grid;
  width: 88px;
  aspect-ratio: 1;
  place-items: center;
  overflow: hidden;
  border-radius: 6px;
  background: rgb(var(--gt-zinc-800));
}

.music-attribution-cover img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.music-attribution-cover svg {
  width: 34px;
  fill: rgb(var(--gt-zinc-400));
}

.music-attribution-details {
  display: flex;
  min-width: 0;
  flex-direction: column;
  align-items: flex-start;
  line-height: 1.45;
}

.music-attribution-title,
.music-attribution-link {
  max-width: 100%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.music-attribution-title {
  font-size: 1rem;
  font-weight: 650;
  color: rgb(var(--gt-white));
}

.music-attribution-link {
  font-size: 0.875rem;
  color: rgb(var(--gt-zinc-400));
}

.music-attribution-title:hover,
.music-attribution-link:hover {
  color: rgb(var(--gt-primary-300));
}

.music-attribution-listen {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  border: 1px solid rgb(var(--gt-zinc-600));
  border-radius: 999px;
  padding: 8px 13px;
  font-size: 0.875rem;
  font-weight: 650;
  color: rgb(var(--gt-zinc-200));
  transition: border-color 150ms ease, background-color 150ms ease, color 150ms ease;
}

.music-attribution-listen:hover {
  border-color: rgb(var(--gt-primary-500));
  background: rgb(var(--gt-primary-900) / 24%);
  color: rgb(var(--gt-white));
}

.music-attribution-listen svg {
  width: 16px;
  fill: currentColor;
}

.music-attribution-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding-right: 12px;
}

.music-attribution-count {
  margin-left: 6px;
  border-radius: 999px;
  padding: 1px 8px;
  background: rgb(var(--gt-zinc-800));
  font-size: 0.75rem;
  font-weight: 650;
  color: rgb(var(--gt-zinc-300));
  vertical-align: middle;
}

.music-attribution-nav {
  display: flex;
  gap: 6px;
}

.music-attribution-nav button {
  display: grid;
  width: 30px;
  height: 30px;
  place-items: center;
  border: 1px solid rgb(var(--gt-zinc-700));
  border-radius: 999px;
  color: rgb(var(--gt-zinc-200));
  transition: border-color 150ms ease, background-color 150ms ease;
}

.music-attribution-nav button:hover {
  border-color: rgb(var(--gt-primary-500));
  background: rgb(var(--gt-primary-900) / 24%);
}

.music-attribution-nav svg {
  width: 16px;
  fill: none;
  stroke: currentColor;
  stroke-width: 2.2;
  stroke-linecap: round;
  stroke-linejoin: round;
}

/* Several detected songs: one swipeable row of cards instead of a tall list. */
.music-attribution-rail {
  display: flex;
  gap: 10px;
  overflow-x: auto;
  overscroll-behavior-x: contain;
  scroll-snap-type: x mandatory;
  scroll-padding-inline: 16px;
  padding: 0 16px 14px;
  scrollbar-width: thin;
}

.music-attribution-rail .music-attribution-track {
  flex: 0 0 min(340px, 84%);
  grid-template-columns: 64px minmax(0, 1fr) auto;
  gap: 12px;
  border: 1px solid rgb(var(--gt-zinc-800));
  border-radius: 8px;
  padding: 10px;
  background: rgb(var(--gt-zinc-950) / 40%);
  scroll-snap-align: start;
}

.music-attribution-rail .music-attribution-cover {
  width: 64px;
}

.music-attribution-rail .music-attribution-listen {
  padding: 7px 11px;
}

.music-attribution-copyright {
  border-top: 1px solid rgb(var(--gt-zinc-800));
  padding: 10px 16px 12px;
  font-size: 0.75rem;
  line-height: 1.5;
  color: rgb(var(--gt-zinc-500));
}

.watch-player-shell :deep(.video-player-container),
.watch-player-shell :deep(.gilads-preroll-container) {
  height: 230px;
}

.mobile-watch-layout {
  --watch-mobile-gutter: 0.75rem;
}

.mobile-watch-layout .watch-player-shell {
  width: calc(100% + (var(--watch-mobile-gutter) * 2));
  margin-top: calc(var(--watch-mobile-gutter) * -1);
  margin-inline: calc(var(--watch-mobile-gutter) * -1);
}

.mobile-watch-layout .watch-player-shell :deep(.video-player-container),
.mobile-watch-layout .watch-player-shell :deep(.gilads-preroll-container) {
  border-radius: 0;
}

.intro-suggestion-player :deep(.video-player-container) {
  height: min(52vw, 360px);
  min-height: 220px;
}

@media (max-width: 520px) {
  .music-attribution-heading {
    padding-inline: 12px;
  }

  .music-attribution-track {
    grid-template-columns: 72px minmax(0, 1fr);
    gap: 12px;
    padding-inline: 12px;
  }

  .music-attribution-cover {
    width: 72px;
  }

  .music-attribution-listen {
    grid-column: 1 / -1;
    justify-content: center;
  }

  .music-attribution-copyright {
    padding-inline: 12px;
  }

  .music-attribution-nav {
    display: none;
  }

  .music-attribution-rail {
    padding-inline: 12px;
    scroll-padding-inline: 12px;
  }

  .music-attribution-rail .music-attribution-track {
    grid-template-columns: 56px minmax(0, 1fr);
    padding: 10px;
  }

  .music-attribution-rail .music-attribution-cover {
    width: 56px;
  }
}

@media (min-width: 640px) {
  .mobile-watch-layout {
    --watch-mobile-gutter: 1rem;
  }
}

@media (min-width: 768px) {
  .watch-player-shell :deep(.video-player-container),
  .watch-player-shell :deep(.gilads-preroll-container) {
    height: clamp(420px, 58vh, 650px);
  }

  .intro-suggestion-player :deep(.video-player-container) {
    height: clamp(320px, 46vh, 520px);
  }
}

.watch-player-shell {
  overflow: hidden;
  border-radius: 0.875rem;
  background: #000;
}

.mobile-watch-layout .watch-player-shell {
  border-radius: 0;
}

.watch-chip {
  display: inline-flex;
  flex-shrink: 0;
  align-items: center;
  gap: 0.375rem;
  border-radius: 999px;
  background: rgb(var(--gt-white) / 0.06);
  padding: 0.25rem 0.625rem;
  color: rgb(var(--gt-zinc-300));
  font-size: 0.75rem;
  font-weight: 500;
  white-space: nowrap;
}

.watch-chip--strong {
  color: rgb(var(--gt-zinc-100));
  font-weight: 600;
}

.watch-chip--hdr {
  background: rgba(250, 204, 21, 0.14);
  color: #fde68a;
  font-weight: 600;
}

.watch-chip--imax {
  background: rgba(79, 195, 247, 0.14);
  color: #b3e5fc;
  font-weight: 700;
  letter-spacing: 0.08em;
}

.watch-chip--warn {
  background: rgba(239, 68, 68, 0.14);
  color: #fca5a5;
}

.watch-chip--link {
  transition: background-color 150ms ease, color 150ms ease;
}

.watch-chip--link:hover {
  background: rgb(var(--gt-white) / 0.1);
  color: rgb(var(--gt-white));
}

.watch-subscribe-button {
  height: 2.25rem;
  flex-shrink: 0;
  padding: 0 1.05rem;
  font-size: 0.875rem;
  font-weight: 700;
  white-space: nowrap;
}

:deep(.watch-pill) {
  display: inline-flex;
  height: 2.25rem;
  align-items: center;
  gap: 0.5rem;
  border-radius: 999px;
  background: rgb(var(--gt-white) / 0.07);
  padding: 0 0.875rem;
  color: rgb(var(--gt-zinc-100));
  font-size: 0.875rem;
  font-weight: 500;
  white-space: nowrap;
  transition: background-color 150ms ease, color 150ms ease;
}

:deep(.watch-pill:hover:not(:disabled)) {
  background: rgb(var(--gt-white) / 0.12);
}

:deep(.watch-pill.is-active) {
  color: rgb(var(--gt-primary-400));
}

:deep(.watch-pill--icon) {
  width: 2.25rem;
  justify-content: center;
  padding: 0;
}

:deep(.watch-pill--primary) {
  background: rgb(var(--gt-zinc-100));
  color: rgb(var(--gt-zinc-950));
  font-weight: 600;
}

:deep(.watch-pill--primary:hover:not(:disabled)) {
  background: rgb(var(--gt-white));
}

.watch-media-card {
  border-radius: 0.875rem;
  background: rgb(var(--gt-white) / 0.04);
  padding: 1rem;
}

.watch-thumb-badge {
  position: absolute;
  right: 0.375rem;
  bottom: 0.375rem;
  border-radius: 0.3125rem;
  background: rgba(12, 12, 14, 0.82);
  padding: 0.0625rem 0.3125rem;
  color: #f2f2f4;
  font-size: 0.6875rem;
  font-weight: 600;
}

.watch-rating-badge {
  border: 1px solid rgb(var(--gt-white) / 0.35);
  border-radius: 0.25rem;
  padding: 0 0.3rem;
  font-size: 0.6875rem;
  font-weight: 600;
  line-height: 1.1rem;
  color: rgb(var(--gt-zinc-100));
}

.watch-thumb-badge--kind {
  right: auto;
  left: 0.375rem;
}

.watch-thumb-badge--geel {
  top: 0.375rem;
  bottom: auto;
  display: inline-flex;
  align-items: center;
  gap: 0.2rem;
  /* Fixed colours: a theme accent can be light enough to hide white text. */
  background: rgba(12, 12, 14, 0.86);
  color: #fff;
}

.watch-thumb-badge--geel svg {
  width: 0.75rem;
  height: 0.75rem;
}

.watch-thumb-badge--quality {
  top: 0.375rem;
  bottom: auto;
}

.watch-thumb-badge--start {
  left: 0.375rem;
  right: auto;
  top: 0.375rem;
  bottom: auto;
}
</style>
