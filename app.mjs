import {countdown,eventState} from './core.mjs?v=20261210-gala1';

const byId = id => document.getElementById(id);
const ja = document.documentElement.lang === 'ja';

const copy = {
  today: ja ? '夕食会が始まりました' : '答谢晚宴开始了',
  past: ja ? 'ご参加ありがとうございました' : '感谢相聚，期待再会',
  upcoming: ja ? 'お会いできる日まで、あと' : '距离相聚，还有',
  calendarTitle: ja ? '2027年 上海Seria年次忘年会' : '2027 上海 Seria 年会',
  calendarLocation: ja
    ? '溪云杏谷民宿（中国・浙江省杭州市桐廬県分水鎮朝陽村、珠洞坞銀杏景区の北西約150m）'
    : '溪云杏谷民宿，浙江省杭州市桐庐县分水镇朝阳村（珠洞坞银杏景区西北约150米）',
  calendarDescription: ja
    ? '12月25日10:50頃に千島湖駅でお迎え。26日9:30に宿を出発。時刻は中国標準時。'
    : '12月25日约10:50千岛湖高铁站接站。12月26日09:30从民宿出发。以上均为北京时间。',
  calendarToast: ja
    ? 'カレンダーファイルを作成しました。WeChatで開けない場合はシステムブラウザをご利用ください。'
    : '已生成日历文件；如微信未打开，可用系统浏览器下载'
};

function showFireworks() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const sky = document.createElement('div');
  sky.className = 'gala-fireworks';
  sky.setAttribute('aria-hidden', 'true');

  const positions = [[21, 27], [72, 24], [48, 50], [84, 56], [17, 67], [56, 17], [64, 71]];
  const colors = ['#c84a60', '#bc772d', '#ffca7b', '#9c284b', '#f59e58'];
  const radius = Math.min(180, innerWidth * 0.28, innerHeight * 0.23);
  positions.forEach(([x, y], index) => {
    const burst = document.createElement('div');
    burst.className = 'gala-firework';
    burst.style.left = `${x}%`;
    burst.style.top = `${y}%`;
    burst.style.setProperty('--firework-delay', `${index * 460}ms`);
    for (let i = 0; i < 24; i++) {
      const spark = document.createElement('span');
      spark.style.color = colors[(i + index) % colors.length];
      spark.style.setProperty('--spark-angle', `${i * 15 + index * 7}deg`);
      spark.style.setProperty('--spark-distance', `${radius * (0.58 + (i % 4) * 0.14)}px`);
      burst.append(spark);
    }
    sky.append(burst);
  });
  document.body.append(sky);
  setTimeout(() => sky.remove(), 5200);
}

let fireworksPlayed = false;
function refreshCountdown() {
  const now = Date.now();
  for (const [key, value] of Object.entries(countdown(now))) {
    const node = byId(key);
    if (node) node.textContent = String(value).padStart(2, '0');
  }
  const state = eventState(now);
  const title = byId('countdown-title');
  if (title) title.textContent = copy[state];
  if (state === 'today' && !fireworksPlayed) {
    fireworksPlayed = true;
    showFireworks();
  }
}
refreshCountdown();
setInterval(refreshCountdown, 1000);

let toastTimer;
function toast(message) {
  const node = byId('toast');
  if (!node) return;
  node.textContent = message;
  node.classList.add('visible');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => node.classList.remove('visible'), 3500);
}

const musicToggle = byId('music-toggle');
const backgroundMusic = byId('background-music');
if (musicToggle && backgroundMusic) {
  const preferenceKey = 'seria-annual-2027-music-muted';
  let musicMuted = false;
  let bufferedMusicSource;
  let autoplayHintShown = false;
  try {
    musicMuted = localStorage.getItem(preferenceKey) === 'true';
  } catch {
    // The page can still play music when storage is unavailable.
  }

  const showMusicState = playing => {
    musicToggle.setAttribute('aria-pressed', String(playing));
    musicToggle.title = playing ? (ja ? '音楽をミュート' : '关闭音乐') : (ja ? '音楽を再生' : '开启音乐');
  };

  const playMusic = async (showError = false) => {
    if (musicMuted || !backgroundMusic.paused) return;
    try {
      if (!backgroundMusic.hasAttribute('src') || backgroundMusic.error) {
        if (backgroundMusic.hasAttribute('data-buffered')) {
          // This CloudBase endpoint returns the full file even for byte-range requests.
          bufferedMusicSource ??= fetch(backgroundMusic.dataset.src, {priority: "low"})
            .then(response => {
              if (!response.ok) throw new Error('Background music request failed');
              return response.blob();
            })
            .then(blob => URL.createObjectURL(blob))
            .catch(error => {
              bufferedMusicSource = undefined;
              throw error;
            });
          const source = await bufferedMusicSource;
          if (musicMuted || !backgroundMusic.paused) return;
          backgroundMusic.src = source;
        } else {
          backgroundMusic.src = backgroundMusic.dataset.src;
        }
      }
      await backgroundMusic.play();
    } catch (error) {
      if (backgroundMusic.paused) showMusicState(false);
      if (error.name === 'NotAllowedError') {
        if (!musicMuted && !autoplayHintShown) {
          autoplayHintShown = true;
          toast(ja ? '音符をタップして音楽を再生' : '点音符开启音乐');
        }
      } else if (showError && error.name !== 'AbortError') {
        toast(ja ? '音楽を再生できませんでした。もう一度お試しください。' : '音乐未能播放，请再试一次。');
      }
    }
  };

  backgroundMusic.addEventListener('playing', () => showMusicState(true));
  for (const event of ['pause', 'waiting', 'ended', 'error']) {
    backgroundMusic.addEventListener(event, () => showMusicState(false));
  }
  musicToggle.addEventListener('click', () => {
    musicMuted = !backgroundMusic.paused;
    try {
      localStorage.setItem(preferenceKey, String(musicMuted));
    } catch {
      // The current page still honors the selected setting.
    }
    if (musicMuted) {
      backgroundMusic.pause();
      showMusicState(false);
    } else {
      void playMusic(true);
    }
  });

  // A real page interaction lets browsers that block audible autoplay start playback.
  const playAfterGesture = event => {
    if (event.isTrusted && !musicToggle.contains(event.target)) void playMusic();
  };
  document.addEventListener('touchend', playAfterGesture, {passive: true});
  document.addEventListener('click', playAfterGesture);

  const playWhenVisible = () => {
    if (document.visibilityState === 'visible') void playMusic();
  };
  document.addEventListener('visibilitychange', playWhenVisible);
  playWhenVisible();
}

function share() {
  const dialog = byId('share-dialog');
  if (dialog?.showModal) dialog.showModal();
}
byId('share-button')?.addEventListener('click', share);
byId('mobile-share')?.addEventListener('click', share);
byId('copy-share-link')?.addEventListener('click', async () => {
  const link = new URL('./', location.href).href;
  const status = byId('share-link-status');
  try {
    await navigator.clipboard.writeText(link);
    if (status) status.textContent = '链接已复制，可以粘贴发送。';
  } catch {
    const field = byId('share-link-value');
    if (field) { field.value = link; field.hidden = false; field.focus(); field.select(); }
    if (status) status.textContent = '请长按或选中上方链接后复制。';
  }
});
byId('share-dialog')?.addEventListener('click', event => {
  if (event.target === event.currentTarget) event.currentTarget.close();
});

byId('calendar-button')?.addEventListener('click', () => {
  const ics = [
    'BEGIN:VCALENDAR', 'VERSION:2.0',
    'PRODID:-//Seria Shanghai//Annual Gala 2027//ZH',
    'CALSCALE:GREGORIAN', 'BEGIN:VEVENT',
    'UID:seria-annual-2027-20261225@seria',
    'DTSTAMP:20261029T000000Z',
    'DTSTART;VALUE=DATE:20261225',
    'DTEND;VALUE=DATE:20261227',
    'SUMMARY:' + copy.calendarTitle,
    'LOCATION:' + copy.calendarLocation,
    'DESCRIPTION:' + copy.calendarDescription,
    'END:VEVENT', 'END:VCALENDAR', ''
  ].join('\\r\\n');
  const url = URL.createObjectURL(new Blob([ics], {type: 'text/calendar;charset=utf-8'}));
  const link = document.createElement('a');
  link.href = url;
  link.download = 'Seria-20261225.ics';
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  toast(copy.calendarToast);
});
const scheduleRows = document.querySelectorAll('.schedule-list > li');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
for (const row of document.querySelectorAll('.schedule-list--burst > li')) {
  const popMarker = () => {
    if (reducedMotion.matches || row.classList.contains('is-popping')) return;
    const fragments = document.createElement('span');
    fragments.className = 'schedule-marker-fragments';
    fragments.setAttribute('aria-hidden', 'true');
    row.classList.add('is-popping');
    row.append(fragments);
    setTimeout(() => {
      fragments.remove();
      row.classList.remove('is-popping');
    }, 820);
  };
  row.addEventListener('pointerenter', event => {
    if (event.pointerType !== 'touch') popMarker();
  });
  row.addEventListener('click', popMarker);
}

if ('IntersectionObserver' in window && !reducedMotion.matches) {
  document.documentElement.classList.add('js-anim');
  scheduleRows.forEach((li, i) => {
    li.style.setProperty('--stagger', `${Math.min(i, 10) * 48}ms`);
  });
  const io = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible');
        io.unobserve(entry.target);
      }
    }
  }, {threshold: 0.08, rootMargin: '0px 0px -30px 0px'});
  document.querySelectorAll('main > .letter, main > .countdown-section, .details > .section-index, .details > .details-heading, footer').forEach(section => {
    section.classList.add('page-reveal');
    io.observe(section);
  });
  document.querySelectorAll('.schedule-day, .detail-lines--after-schedule, .program-section').forEach(el => io.observe(el));
}
