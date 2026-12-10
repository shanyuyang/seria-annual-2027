import {countdown,eventState} from './core.mjs';

const byId = id => document.getElementById(id);
const ja = document.documentElement.lang === 'ja';

const copy = {
  today: ja ? 'お会いするのは、今日' : '相聚，就在今天',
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

function refreshCountdown() {
  for (const [key, value] of Object.entries(countdown())) {
    const node = byId(key);
    if (node) node.textContent = String(value).padStart(2, '0');
  }
  const state = eventState();
  const title = byId('countdown-title');
  if (title) title.textContent = copy[state];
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
if ('IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
  document.documentElement.classList.add('js-anim');
  document.querySelectorAll('.schedule-list li').forEach((li, i) => {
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
  document.querySelectorAll('.schedule-day, .detail-lines--after-schedule').forEach(el => io.observe(el));
}
