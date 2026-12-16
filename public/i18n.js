// English / Arabic text for every page. The choice is kept on this device.
//   I18N.t(key, {vars})   text in the current language ({name} placeholders filled in)
//   I18N.apply()          fills every element that has data-i18n="key" (and sets RTL for Arabic)
//   I18N.onChange(fn)     runs fn after the language changes (to redraw messages made in code)
//   I18N.toggle(button)   makes a button switch between English and Arabic
(function () {
  const D = {
    en: {
      // shared
      app: 'Ghayma live',
      online: 'online', offline: 'offline',
      uno_on: 'Uno connected', uno_off: 'no Uno',
      on: 'ON', off: 'OFF',
      min: '{n} min', min_few: '{n} min', sec: '{n} s',
      c_red: 'red', c_white: 'white', c_black: 'black',
      cls_clear: 'clear air', cls_light: 'light fog', cls_dense: 'dense fog', cls_cond: 'condensation', cls_condfog: 'condensation + fog',

      // login and home
      password: 'Password', login: 'Log in',
      err_wrong: 'Wrong password.', err_many: 'Too many wrong tries. Wait 15 minutes and try again.',
      idx_intro: 'Log in with the password on both devices. Everyone logged in controls the same fan.',
      idx_phone: '<b>On the phone</b> (camera + AI):',
      idx_laptop: '<b>On the laptop</b> (Chrome or Edge, Uno plugged in):',
      logout: 'Log out on this device',

      // phone page
      cam_title: 'Ghayma camera',
      start: '1. Start camera', flip: 'Switch camera', lock: 'Lock exposure',
      light_off: 'Light: off', light_on: 'Light: ON',
      torch_start: 'Start the camera to use the phone\'s light. Use the light the same way when training and when watching: it changes the colours the AI sees.',
      torch_ok: 'Use the light the same way when training and when watching: it changes the colours the AI sees.',
      torch_none_front: 'This camera has no light the browser can switch (the front camera usually has none: press Switch camera).',
      torch_none_back: 'This camera has no light the browser can switch. It works in Chrome on Android with the back camera; iPhone browsers do not allow it.',
      torch_fail: 'Could not switch the light: {e}',
      zoom: 'Zoom', zoom_in: 'Zoom in', zoom_out: 'Zoom out',
      zoom_start: 'Start the camera to use zoom. Set the zoom before finding the target: changing it finds the target again.',
      zoom_camera: 'Using the phone camera\'s own zoom (up to {max}x). Set the zoom before finding the target: changing it finds the target again.',
      zoom_digital: 'Digital zoom (this camera has no zoom control): it enlarges the centre of the picture. Set the zoom before finding the target: changing it finds the target again.',
      zoom_refused: 'The camera refused its zoom, so digital zoom is used instead.',
      find_title: '<b>2. Find the target.</b> Point the camera at the red, white and black target in clear air. The page finds the three colours by itself when the camera starts; press "Find target" to look again.',
      find: 'Find target', clear_marks: 'Clear marks',
      find_hint: 'If it picks the wrong spots: press "Clear marks", then tap <b>red</b>, <b>white</b>, <b>black</b> on the picture yourself.',
      marks_none: 'Not found yet.',
      looking: 'Looking for the target...',
      why_missing: 'no clear {list}', why_apart: 'the red, white and black are not together in one place',
      not_found: 'Target not found clearly ({why}). Point the camera at the target in clear air, move closer or zoom in, try the light, then press "Find target". Or tap red, white, black yourself.',
      found: 'Target found: red {r}%, white {w}%, black {b}% match; the target area is {c}% these colours. Check the boxes sit on the right colours; if not, press "Clear marks" and tap them yourself.',
      marks_all: 'All 3 marks placed.',
      marks_hand: '{n} / 3 placed by hand. Tap {next} next, or press "Find target".',
      start_first: 'Start the camera first.',
      cam_error: 'Camera error: {e}\nThe page must be opened with https and camera permission allowed.',
      lock_none: 'This phone/browser does not let the page lock exposure. Keep lighting steady instead.',
      lock_ok: 'Locked: {list}', lock_fail: 'Could not lock exposure: {e}',
      teach_title: '<b>3. Teach the AI.</b> Hold the phone steady, then record each situation for 4 seconds.',
      rec_clear: 'Record: clear air', rec_light: 'Record: light fog', rec_dense: 'Record: dense fog',
      rec_cond: 'Record: condensation (no fog)', rec_condfog: 'Record: condensation + fog',
      optional_note: '<b>Optional:</b> if water condenses on the target or the lens, record it too, so the AI does not mistake it for fog. The fan stays off for condensation alone.',
      no_samples: 'No samples yet.', samples: 'Samples: {list}',
      train: 'Train AI', wipe: 'Delete samples', export: 'Export data',
      not_trained: 'Not trained.',
      save_ai: 'Save AI permanently', forget_ai: 'Forget saved AI', download_ai: 'Download AI file', load_ai: 'Load AI file',
      place_marks_first: 'Find the target (or place the red, white and black marks) first.',
      need_samples: 'Need at least 8 samples of "clear air" and of one other situation.',
      trained: 'Trained on {n} samples. {summary}{extra} Press "Save AI permanently" to keep it after you close this page.',
      ignored: ' {n} older samples (recorded before condensation support) were not used; press "Delete samples" and record again to clean up.',
      colour_only: ' This AI uses colour only: record again to add the texture inputs that tell condensation from fog.',
      confirm_wipe: 'Delete all recorded samples? A saved AI is kept.',
      summary: 'Knows: {classes}. Fan turns on for: {fan}.',
      old_ai: ' (Older colour-only AI: train again to tell condensation from fog.)',
      acc: ' Training accuracy {p}%.', acc_cv: ' Training accuracy {p}%, held-out check {cv}%.',
      using_saved: 'Using the AI saved on this phone', loaded_file: 'Loaded the AI from the file and saved it on this phone',
      record_info: '{how} (saved {date}, trained on {n} samples). {summary}{marks}',
      marks_restored: ' Marks restored: if the phone or the target moved, press "Find target".',
      saved_on: 'Saved on this phone: AI from {date}. It loads by itself when you open this page.',
      saved_none: 'No AI saved on this phone yet.',
      save_tip: ' Tip: also press "Download AI file" to keep a copy.',
      save_fail: 'Could not save on this phone ({e}). Use "Download AI file" instead.',
      confirm_forget: 'Forget the AI saved on this phone? The AI in use now keeps working until you close the page.',
      bad_file: 'This is not a Ghayma AI file. Pick a file made with "Download AI file".',
      live_title: '<b>4. Live.</b>',
      fan_decision: 'Fan decision:', ai_controls: 'AI controls the fan',
      cycle_a: 'When fog is seen the fan runs for', cycle_min: 'min, then pauses', cycle_sec: 'seconds so the mist can settle; then the AI looks again.',
      cycle_saved: 'These times stay on this phone until you change them.',
      again: 'Check again', stop: 'Stop',
      p_off: 'The AI is not controlling the fan. Tick "AI controls the fan" to start watching for fog.',
      p_running: 'Fog seen at {time}. Fan ON for {left} more, then it pauses {pause} and the AI looks again.',
      p_settling: 'Fan paused so the mist can settle. The AI looks again in {left}.',
      p_watch: 'Watching for fog. When the AI sees it, the fan runs for {run}, then pauses {pause} and looks again.',
      p_untrained: 'Train the AI first, then it will watch for fog.',
      probs_none: 'Train the AI to see live predictions.',
      fog_total: 'Fog in total (what the fan reacts to): <b>{p}%</b>',
      feat: 'saturation {a} | contrast {b} | relative red {c} | black level {d} | speckle {e} | edge sharpness {f}',
      recording: 'recording {label}...',
      viewer_on: 'This camera is being shown live (on the laptop or the judges\' link).',

      // laptop bridge, default mode
      bridge_title: 'Ghayma bridge',
      bridge_intro: 'Use this page in <b>Chrome or Edge on a computer</b>, with the Uno plugged in over USB.',
      connect: 'Connect Uno', reconnect: 'Reconnect Uno', connect_any: 'My board isn\'t listed',
      bridge_tip: 'Close the Arduino IDE Serial Monitor first. It would block the port. In the list, pick the Arduino (USB), not a Bluetooth port.',
      fan_mode: 'Fan mode:', mode_auto: 'AI (phone decides)', mode_on: 'Always on', mode_off: 'Always off',
      fan_now: 'Fan now:', uno_reports: 'Uno reports:', nothing_yet: 'nothing yet', uno_fan_on: 'fan ON', uno_fan_off: 'fan off',
      phone_label: 'Phone:',
      ph_not_seen: 'not seen / AI off',
      ph_held: 'AI saw fog: fan ON for {left} more, then it pauses and the AI looks again',
      ph_quiet: 'phone quiet, fan finishes its run: {left} left (set Fan mode to Always off to stop it here)',
      ph_settling: 'connected, fan paused so the mist can settle',
      ph_watching: 'connected, AI watching for fog',
      hack_open: 'Hackathon mode',
      no_serial: 'Web Serial is not supported here. Use Chrome or Edge on a computer.',
      log_open_fail: 'Could not open the port ({e}). Close the Arduino IDE Serial Monitor and any other bridge tab, then press Connect Uno again.',
      log_connected: 'Connected to USB device {id}{note}',
      log_known: ' (Arduino or USB serial chip).', log_unknown: ' (not a known Arduino chip: if nothing works, pick another port).',
      log_no_port_all: 'No port chosen.',
      log_no_port: 'No port chosen. If the Uno was not in the list, check the USB cable, or press "My board isn\'t listed".',
      log_lost: 'Lost the Uno ({e}). Check the USB cable, then press Connect Uno.',
      log_stopped: 'The Uno stopped responding. Press Connect Uno.',
      log_reconnecting: 'Reconnecting to the Uno chosen before...',
      log_unplugged: 'Uno unplugged. Plug it back in; the page reconnects by itself.',
      log_plugged: 'Uno plugged in, reconnecting...',
      log_send_fail: 'Could not send to the Uno ({e}). Check that you picked the Arduino port, not Bluetooth, then press Connect Uno.',

      // laptop bridge, hackathon mode
      h_tagline: 'The phone\'s AI watches the air and runs the fan when it sees fog',
      h_phone: 'Phone', h_uno: 'Uno', h_connect_uno: 'Connect Uno', h_no_uno: 'No Uno', h_laptop_off: 'Laptop offline', h_view_only: 'View only', h_ph_quiet: 'Phone quiet: the laptop finishes this run, {left} left',
      h_mode: 'Fan mode', h_mode_auto: 'AI', h_mode_on: 'On', h_mode_off: 'Off',
      h_fullscreen: 'Full screen', h_exit: 'Default mode',
      h_live: 'Live',
      h_waiting: 'Waiting for the phone camera. Open the camera page on the phone and press Start camera.',
      h_paused_feed: 'The phone stopped sending pictures. Is its screen on?',
      h_fog: 'Fog the AI sees',
      h_threshold: 'Fan starts at {p}%',
      h_fan_on: 'Fan running', h_fan_off: 'Fan off',
      h_ph_off: 'The AI is not controlling the fan',
      h_ph_watching: 'Watching the air',
      h_ph_running: '{left} left in this run',
      h_ph_settling: 'Pausing so the mist settles: {left}',
      h_ph_manual_on: 'Switched on by hand (Always on)',
      h_ph_manual_off: 'Switched off by hand (Always off)',
      h_sees: 'What the AI sees',
      h_starts_fan: 'starts the fan', h_no_fan: 'no fan',
      h_untrained: 'No AI trained on the phone yet.',
      h_timeline: 'Fog, last 3 minutes',
      h_fan_band: 'fan running', h_line_fog: 'fog %', h_line_thr: 'fan threshold',
      h_tip: '{time}: fog {p}%{fan}', h_tip_fan: ', fan running',
      h_events: 'Events', h_no_events: 'Nothing yet.',
      h_ev_fog: 'Fog seen: fan on for {run}',
      h_ev_pause: 'Run over: pausing {pause}',
      h_ev_watch: 'Looking at the air again',
      h_ev_auto_on: 'AI took control of the fan',
      h_ev_auto_off: 'AI stopped controlling the fan',
      h_ev_phone: 'Phone connected', h_ev_phone_lost: 'Phone stopped sending',
      h_ev_uno: 'Uno connected', h_ev_uno_lost: 'Uno disconnected',
      h_ev_mode: 'Fan mode: {mode}',
      h_qr: 'See the code on GitHub',
      h_fps: '{n} pictures/s', h_now: 'now', sep: ', '
    },
    ar: {
      // Word list, used the same way everywhere:
      //   AI = الذكاء الاصطناعي · target = بطاقة الألوان · marks = المربعات
      //   condensation = قطرات الماء · fan run = تشغيل · pause = استراحة · AI mode = تلقائي
      app: 'غيمة',
      online: 'متصل', offline: 'غير متصل',
      uno_on: 'الأردوينو متصل', uno_off: 'الأردوينو غير متصل',
      on: 'تعمل', off: 'متوقفة',
      min: '{n} دقيقة', min_one: 'دقيقة واحدة', min_two: 'دقيقتان', min_few: '{n} دقائق',
      sec: '{n} ثانية', sec_one: 'ثانية واحدة', sec_two: 'ثانيتان', sec_few: '{n} ثوانٍ',
      c_red: 'الأحمر', c_white: 'الأبيض', c_black: 'الأسود',
      cls_clear: 'هواء صافٍ', cls_light: 'ضباب خفيف', cls_dense: 'ضباب كثيف', cls_cond: 'قطرات ماء', cls_condfog: 'قطرات ماء مع ضباب',

      password: 'كلمة المرور', login: 'دخول',
      err_wrong: 'كلمة المرور غير صحيحة.', err_many: 'محاولات خاطئة كثيرة. انتظر 15 دقيقة ثم حاول من جديد.',
      idx_intro: 'ادخل بكلمة المرور على الهاتف والحاسوب. كل من يدخل يتحكم بالمروحة نفسها.',
      idx_phone: '<b>على الهاتف</b> (الكاميرا والذكاء الاصطناعي):',
      idx_laptop: '<b>على الحاسوب</b> (كروم أو إيدج، مع توصيل الأردوينو):',
      logout: 'الخروج من هذا الجهاز',

      cam_title: 'غيمة: كاميرا الهاتف',
      start: '1. شغّل الكاميرا', flip: 'بدّل الكاميرا', lock: 'ثبّت سطوع الصورة',
      light_off: 'الضوء: مطفأ', light_on: 'الضوء: يعمل',
      torch_start: 'شغّل الكاميرا أولاً لتستخدم ضوء الهاتف. أبقِ الضوء كما هو في التدريب وفي المراقبة، لأنه يغيّر الألوان.',
      torch_ok: 'أبقِ الضوء كما هو في التدريب وفي المراقبة، لأنه يغيّر الألوان.',
      torch_none_front: 'لا يمكن تشغيل ضوء لهذه الكاميرا. الكاميرا الأمامية غالباً بلا ضوء: اضغط «بدّل الكاميرا».',
      torch_none_back: 'لا يمكن تشغيل ضوء لهذه الكاميرا. الضوء يعمل في كروم على أندرويد بالكاميرا الخلفية، ولا يعمل على آيفون.',
      torch_fail: 'لم يتغيّر الضوء: {e}',
      zoom: 'التقريب', zoom_in: 'قرّب', zoom_out: 'بعّد',
      zoom_start: 'شغّل الكاميرا أولاً لتستخدم التقريب. اضبط التقريب قبل البحث عن بطاقة الألوان، لأن تغييره يعيد البحث.',
      zoom_camera: 'تقريب من عدسة الهاتف (حتى {max}x). اضبطه قبل البحث عن بطاقة الألوان، لأن تغييره يعيد البحث.',
      zoom_digital: 'تقريب رقمي: يكبّر وسط الصورة، لأن هذه الكاميرا لا تسمح بالتقريب. اضبطه قبل البحث عن بطاقة الألوان، لأن تغييره يعيد البحث.',
      zoom_refused: 'رفضت الكاميرا التقريب، فاستُخدم التقريب الرقمي.',
      find_title: '<b>2. ابحث عن بطاقة الألوان.</b> وجّه الكاميرا إلى البطاقة الحمراء والبيضاء والسوداء والهواء صافٍ. تبحث الصفحة عنها وحدها عند تشغيل الكاميرا، ويمكنك الضغط على «ابحث عن البطاقة» لتبحث مرة أخرى.',
      find: 'ابحث عن البطاقة', clear_marks: 'امسح المربعات',
      find_hint: 'إذا وقعت المربعات في مكان خطأ: اضغط «امسح المربعات»، ثم المس على الصورة <b>الأحمر</b> ثم <b>الأبيض</b> ثم <b>الأسود</b>.',
      marks_none: 'لم تُوجد البطاقة بعد.',
      looking: 'جارٍ البحث عن بطاقة الألوان...',
      why_missing: '{list} غير واضح', why_apart: 'الألوان الثلاثة ليست متجاورة',
      not_found: 'لم تُوجد بطاقة الألوان ({why}). وجّهها إلى البطاقة والهواء صافٍ، واقترب أو قرّب الصورة، وجرّب الضوء، ثم اضغط «ابحث عن البطاقة». أو المس الألوان الثلاثة بنفسك.',
      found: 'وُجدت بطاقة الألوان. وضوح الألوان: الأحمر {r}%، الأبيض {w}%، الأسود {b}%. تأكد أن كل مربع فوق لونه، وإلا فاضغط «امسح المربعات» والمسها بنفسك.',
      marks_all: 'المربعات الثلاثة في مكانها.',
      marks_hand: 'وضعت {n} من 3. المس {next} الآن، أو اضغط «ابحث عن البطاقة».',
      start_first: 'شغّل الكاميرا أولاً.',
      cam_error: 'لم تعمل الكاميرا: {e}\nافتح الصفحة برابط يبدأ بـ https، واسمح لها باستخدام الكاميرا.',
      lock_none: 'هذا الهاتف لا يسمح بتثبيت سطوع الصورة. حاول أن تبقى الإضاءة ثابتة.',
      lock_ok: 'تم التثبيت: {list}', lock_fail: 'لم يثبت سطوع الصورة: {e}',
      teach_title: '<b>3. علّم الذكاء الاصطناعي.</b> أمسك الهاتف ثابتاً، وسجّل كل حالة 4 ثوانٍ.',
      rec_clear: 'سجّل: هواء صافٍ', rec_light: 'سجّل: ضباب خفيف', rec_dense: 'سجّل: ضباب كثيف',
      rec_cond: 'سجّل: قطرات ماء بلا ضباب', rec_condfog: 'سجّل: قطرات ماء مع ضباب',
      optional_note: '<b>اختياري:</b> إذا ظهرت قطرات ماء على البطاقة أو العدسة فسجّلها أيضاً، كي لا يظنها الذكاء الاصطناعي ضباباً. لا تعمل المروحة بسبب قطرات الماء وحدها.',
      no_samples: 'لم تسجّل أي عينة بعد.', samples: 'العينات: {list}',
      train: 'درّب الذكاء الاصطناعي', wipe: 'احذف العينات', export: 'صدّر البيانات',
      not_trained: 'لم يُدرَّب بعد.',
      save_ai: 'احفظه على الهاتف', forget_ai: 'احذف المحفوظ', download_ai: 'نزّل نسخة في ملف', load_ai: 'افتح ملفاً محفوظاً',
      place_marks_first: 'ابحث عن بطاقة الألوان أولاً، أو المس الأحمر والأبيض والأسود بنفسك.',
      need_samples: 'سجّل 8 عينات على الأقل من «هواء صافٍ»، و8 من حالة أخرى.',
      trained: 'تم التدريب على {n} عينة. {summary}{extra} اضغط «احفظه على الهاتف» كي لا يضيع عند إغلاق الصفحة.',
      ignored: ' لم تُستخدم {n} عينة قديمة. اضغط «احذف العينات» وسجّل من جديد.',
      colour_only: ' هذا الذكاء يعتمد على الألوان فقط. سجّل من جديد ليتعلّم التفريق بين قطرات الماء والضباب.',
      confirm_wipe: 'هل تحذف كل العينات؟ لن يُحذف الذكاء الاصطناعي المحفوظ.',
      summary: 'يعرف: {classes}. تعمل المروحة عند: {fan}.',
      old_ai: ' (هذا ذكاء قديم يعتمد على الألوان فقط. درّبه من جديد ليفرّق بين قطرات الماء والضباب.)',
      acc: ' الدقة {p}%.', acc_cv: ' الدقة {p}%، وعلى عينات لم يتدرّب عليها {cv}%.',
      using_saved: 'يعمل الذكاء الاصطناعي المحفوظ على هذا الهاتف', loaded_file: 'فُتح الملف وحُفظ على هذا الهاتف',
      record_info: '{how} (محفوظ {date}، ودُرّب على {n} عينة). {summary}{marks}',
      marks_restored: ' المربعات في أماكنها السابقة. إذا تحرّك الهاتف أو البطاقة فاضغط «ابحث عن البطاقة».',
      saved_on: 'محفوظ على هذا الهاتف منذ {date}، ويعمل وحده كلما فتحت الصفحة.',
      saved_none: 'لا يوجد ذكاء اصطناعي محفوظ على هذا الهاتف.',
      save_tip: ' ننصح أيضاً بالضغط على «نزّل نسخة في ملف» للاحتفاظ بنسخة احتياطية.',
      save_fail: 'لم يُحفظ على الهاتف ({e}). استخدم «نزّل نسخة في ملف».',
      confirm_forget: 'هل تحذف الذكاء الاصطناعي المحفوظ على هذا الهاتف؟ يبقى الحالي يعمل حتى تغلق الصفحة.',
      bad_file: 'هذا الملف ليس من غيمة. اختر ملفاً نزّلته بزر «نزّل نسخة في ملف».',
      live_title: '<b>4. المراقبة.</b>',
      fan_decision: 'المروحة:', ai_controls: 'دع الذكاء الاصطناعي يشغّل المروحة',
      cycle_a: 'إذا رأى الضباب تعمل المروحة', cycle_min: 'دقيقة، ثم تستريح', cycle_sec: 'ثانية ليتجمّع الضباب من جديد، ثم يفحص الهواء مرة أخرى.',
      cycle_saved: 'يحفظ الهاتف هذه الأوقات حتى تغيّرها.',
      again: 'افحص الآن', stop: 'أوقف',
      p_off: 'الذكاء الاصطناعي لا يتحكم بالمروحة الآن. فعّل «دع الذكاء الاصطناعي يشغّل المروحة» ليبدأ مراقبة الضباب.',
      p_running: 'رأى الضباب الساعة {time}. المروحة تعمل، بقي {left}، ثم استراحة {pause} وفحص جديد.',
      p_settling: 'استراحة ليتجمّع الضباب. فحص جديد بعد {left}.',
      p_watch: 'يراقب الهواء. إذا رأى الضباب تعمل المروحة {run}، ثم استراحة {pause} وفحص جديد.',
      p_untrained: 'درّب الذكاء الاصطناعي أولاً ليبدأ مراقبة الضباب.',
      probs_none: 'درّب الذكاء الاصطناعي لترى ما يراه الآن.',
      fog_total: 'مجموع الضباب (المروحة تعتمد عليه): <b>{p}%</b>',
      feat: 'تشبّع اللون {a} | التباين {b} | قوة الأحمر {c} | عمق الأسود {d} | البقع {e} | وضوح الحواف {f}',
      recording: 'جارٍ التسجيل: {label}...',
      viewer_on: 'الكاميرا تُعرض الآن مباشرة (على الحاسوب أو في رابط لجنة التحكيم).',

      bridge_title: 'غيمة: صفحة الحاسوب',
      bridge_intro: 'افتح هذه الصفحة في <b>كروم أو إيدج على الحاسوب</b>، ووصّل الأردوينو بكابل USB.',
      connect: 'وصّل الأردوينو', reconnect: 'أعد توصيل الأردوينو', connect_any: 'الأردوينو لا يظهر في القائمة',
      bridge_tip: 'أغلق Serial Monitor في برنامج Arduino IDE أولاً، لأنه يمنع الاتصال. اختر من القائمة منفذ الأردوينو (USB)، وليس منفذ بلوتوث.',
      fan_mode: 'المروحة:', mode_auto: 'تلقائي (يقرر الهاتف)', mode_on: 'تعمل دائماً', mode_off: 'متوقفة دائماً',
      fan_now: 'المروحة الآن:', uno_reports: 'الأردوينو يقول:', nothing_yet: 'لا شيء بعد', uno_fan_on: 'المروحة تعمل', uno_fan_off: 'المروحة متوقفة',
      phone_label: 'الهاتف:',
      ph_not_seen: 'لا يصل شيء من الهاتف، أو المراقبة متوقفة',
      ph_held: 'رأى الضباب: المروحة تعمل، بقي {left}، ثم استراحة وفحص جديد',
      ph_quiet: 'انقطع الهاتف، والمروحة تُكمل التشغيل: بقي {left} (لإيقافها اختر «متوقفة دائماً»)',
      ph_settling: 'متصل، في استراحة ليتجمّع الضباب',
      ph_watching: 'متصل، ويراقب الهواء',
      hack_open: 'وضع العرض (هاكاثون)',
      no_serial: 'هذا المتصفح لا يستطيع الاتصال بالأردوينو. استخدم كروم أو إيدج على الحاسوب.',
      log_open_fail: 'لم يتصل بالأردوينو ({e}). أغلق Serial Monitor وأي صفحة حاسوب أخرى مفتوحة، ثم اضغط «وصّل الأردوينو».',
      log_connected: 'تم الاتصال بجهاز USB رقم {id}{note}',
      log_known: ' (أردوينو).', log_unknown: ' (قد لا يكون أردوينو: إن لم تعمل المروحة فاختر منفذاً آخر).',
      log_no_port_all: 'لم تختر أي منفذ.',
      log_no_port: 'لم تختر أي منفذ. إذا لم يظهر الأردوينو فتحقق من كابل USB، أو اضغط «الأردوينو لا يظهر في القائمة».',
      log_lost: 'انقطع الأردوينو ({e}). تحقق من كابل USB، ثم اضغط «وصّل الأردوينو».',
      log_stopped: 'الأردوينو لا يستجيب. اضغط «وصّل الأردوينو».',
      log_reconnecting: 'جارٍ الاتصال بالأردوينو المختار سابقاً...',
      log_unplugged: 'فُصل الأردوينو. أعد توصيله، وستتصل الصفحة به وحدها.',
      log_plugged: 'وُصل الأردوينو، جارٍ الاتصال...',
      log_send_fail: 'لم يصل الأمر إلى الأردوينو ({e}). تأكد أنك اخترت منفذ الأردوينو وليس البلوتوث، ثم اضغط «وصّل الأردوينو».',

      h_tagline: 'الهاتف يراقب الهواء بالذكاء الاصطناعي، ويشغّل المروحة إذا رأى الضباب',
      h_phone: 'الهاتف', h_uno: 'الأردوينو', h_connect_uno: 'وصّل الأردوينو', h_no_uno: 'الأردوينو غير متصل', h_laptop_off: 'الحاسوب غير متصل', h_view_only: 'للمشاهدة فقط', h_ph_quiet: 'انقطع الهاتف، والحاسوب يُكمل التشغيل: بقي {left}',
      h_mode: 'المروحة', h_mode_auto: 'تلقائي', h_mode_on: 'تعمل', h_mode_off: 'متوقفة',
      h_fullscreen: 'ملء الشاشة', h_exit: 'الصفحة العادية',
      h_live: 'مباشر',
      h_waiting: 'بانتظار كاميرا الهاتف. افتح صفحة الكاميرا على الهاتف واضغط «شغّل الكاميرا».',
      h_paused_feed: 'توقفت الصور من الهاتف. هل شاشته مطفأة؟',
      h_fog: 'نسبة الضباب',
      h_threshold: 'تعمل المروحة من {p}%',
      h_fan_on: 'المروحة تعمل', h_fan_off: 'المروحة متوقفة',
      h_ph_off: 'الذكاء الاصطناعي لا يتحكم بالمروحة',
      h_ph_watching: 'يراقب الهواء',
      h_ph_running: 'بقي {left} من التشغيل',
      h_ph_settling: 'استراحة ليتجمّع الضباب: {left}',
      h_ph_manual_on: 'مُشغّلة يدوياً',
      h_ph_manual_off: 'مُطفأة يدوياً',
      h_sees: 'ماذا يرى الذكاء الاصطناعي',
      h_starts_fan: 'يشغّل المروحة', h_no_fan: 'لا يشغّلها',
      h_untrained: 'لم يُدرَّب الذكاء الاصطناعي على الهاتف بعد.',
      h_timeline: 'الضباب في آخر 3 دقائق',
      h_fan_band: 'المروحة تعمل', h_line_fog: 'نسبة الضباب', h_line_thr: 'حدّ تشغيل المروحة',
      h_tip: '{time}: ضباب {p}%{fan}', h_tip_fan: '، والمروحة تعمل',
      h_events: 'ما حدث', h_no_events: 'لا شيء بعد.',
      h_ev_fog: 'رأى الضباب: المروحة تعمل {run}',
      h_ev_pause: 'انتهى التشغيل: استراحة {pause}',
      h_ev_watch: 'فحص جديد للهواء',
      h_ev_auto_on: 'الذكاء الاصطناعي يتحكم بالمروحة',
      h_ev_auto_off: 'توقف الذكاء الاصطناعي عن التحكم بالمروحة',
      h_ev_phone: 'اتصل الهاتف', h_ev_phone_lost: 'انقطع الهاتف',
      h_ev_uno: 'اتصل الأردوينو', h_ev_uno_lost: 'انقطع الأردوينو',
      h_ev_mode: 'المروحة: {mode}',
      h_qr: 'امسح الرمز لترى الكود على GitHub',
      h_fps: '{n} صورة في الثانية', h_now: 'الآن', sep: '، '
    }
  };

  let lang = 'en';
  try { lang = localStorage.getItem('ghayma-lang') === 'ar' ? 'ar' : 'en'; } catch (e) {}
  const listeners = [];

  function t(key, vars) {
    // Arabic number forms for minutes and seconds: 2 is دقيقتان / ثانيتان, 3 to 10 take
    // the plural (3 دقائق / 3 ثوانٍ), 1 and 11 or more the singular.
    if (lang === 'ar' && (key === 'min' || key === 'sec') && vars && Number.isInteger(+vars.n)) {
      if (+vars.n === 1) key += '_one';
      else if (+vars.n === 2) key += '_two';
      else if (+vars.n >= 3 && +vars.n <= 10) key += '_few';
    }
    let s = D[lang][key];
    if (s === undefined) s = D.en[key];
    if (s === undefined) s = key;
    if (vars) s = s.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? vars[k] : m));
    return s;
  }
  function apply(root) {
    const html = document.documentElement;
    html.lang = lang;
    html.dir = lang === 'ar' ? 'rtl' : 'ltr';
    (root || document).querySelectorAll('[data-i18n]').forEach(el => { el.innerHTML = t(el.dataset.i18n); });
    (root || document).querySelectorAll('[data-i18n-aria]').forEach(el => { el.setAttribute('aria-label', t(el.dataset.i18nAria)); });
    if (document.body && document.body.dataset.title) document.title = t(document.body.dataset.title);
    document.querySelectorAll('[data-lang-toggle]').forEach(label);
  }
  function label(btn) {
    // Each language is named in itself, so either reader can find their way back.
    btn.textContent = lang === 'ar' ? 'English' : 'عربي';
    btn.lang = lang === 'ar' ? 'en' : 'ar';
  }
  function setLang(l) {
    lang = l === 'ar' ? 'ar' : 'en';
    try { localStorage.setItem('ghayma-lang', lang); } catch (e) {}
    apply();
    listeners.forEach(f => { try { f(lang); } catch (e) {} });
  }
  function toggle(btn) {
    btn.setAttribute('data-lang-toggle', '');
    label(btn);
    btn.addEventListener('click', () => setLang(lang === 'ar' ? 'en' : 'ar'));
  }
  window.I18N = { t, apply, setLang, toggle, onChange: f => listeners.push(f), get lang() { return lang; }, dict: D };
})();
