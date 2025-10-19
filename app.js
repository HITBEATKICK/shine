/* app.js
 - 4단계(Place, Mood, Flow, Extras) 라디얼 구현
 - 각 단계마다 option 순서를 'NE, NW, SE, SW' 순으로 배열해서 한 번에 처리
 - 클릭하면 selections 기록 → 다음 단계로 전환 → 마지막 단계 선택 시 selections 콘솔 출력 (필요하면 결과 페이지로 이동)
 - hover images는 사분면(NE/NW/SE/SW)에 맞춰 항상 동일한 4개를 사용 (파일: radialhover1..4)
*/

(function(){
  // Steps data: 각 단계에서 options 배열은 화면의 사분면 순서(NE, NW, SE, SW)로 대응됩니다.
  const steps = [
    {
      id: 'place',
      title: '어디에서 음악을 만나고 싶나요?',
      hint: '당신의 오늘에 맞는 무대를 고르세요.',
      options: [
        { value:'lawn', label:'잔디밭', en:'Lawn' },       // NE
        { value:'forest', label:'숲속', en:'Forest' },    // NW
        { value:'valley', label:'계곡', en:'Valley' },    // SE
        { value:'sea', label:'바닷가', en:'Sea' }         // SW
      ]
    },
    {
      id: 'mood',
      title: '어떤 결의 음악을 기대하나요?',
      hint: '클래식의 흐름 속에서 오늘의 무드를 골라보세요.',
      options: [
        { value:'baroque', label:'정교한 선율', en:'Baroque' },         // NE
        { value:'romantic', label:'강렬한 감정', en:'Romanticism' },   // NW
        { value:'impression', label:'몽환적 음색', en:'Impressionism' },// SE
        { value:'post', label:'자유로운 형식', en:'Postmodernism' }    // SW
      ]
    },
    {
      id: 'flow',
      title: '몸과 시선은 어떻게 흐르면 좋을까요?',
      hint: '관람의 리듬을 정하면 공연이 더 가까워집니다.',
      options: [
        { value:'recline', label:'편안히 누워', en:'Recline' }, // NE
        { value:'lounge', label:'자유롭게 앉아', en:'Lounge' }, // NW
        { value:'settle', label:'좌석에서 몰입', en:'Settle' }, // SE
        { value:'wander', label:'가볍게 돌아다니며', en:'Wander' } // SW
      ]
    },
    {
      id: 'extras',
      title: '공연의 여운은 어떻게 이어질까요?',
      hint: '연주자와의 교류 혹은 페스티벌적 즐거움을 고르세요.',
      options: [
        { value:'dialogue', label:'연주자와 소통', en:'Dialogue' },      // NE
        { value:'refresh', label:'다과 시간', en:'Refreshment' },        // NW
        { value:'play', label:'음악 플레이존', en:'Playground' },        // SE
        { value:'fire', label:'불빛 마당', en:'Fireworks' }              // SW
      ]
    }
  ];

  // DOM refs
  const container = document.getElementById('radialContainer');
  const overlay = document.getElementById('overlay');
  const hitsGroup = overlay.querySelector('.hits');

  const imgLine   = document.getElementById('img-line');
  const imgPlate  = document.getElementById('img-plate');
  const imgInner  = document.getElementById('img-inner');
  const imgCenter = document.getElementById('img-center');

  const hoverNE = document.getElementById('hover-ne'); // radialhover1.svg
  const hoverNW = document.getElementById('hover-nw'); // radialhover2.svg
  const hoverSW = document.getElementById('hover-sw'); // radialhover3.svg
  const hoverSE = document.getElementById('hover-se'); // radialhover4.svg

  const hoverTextNE = document.getElementById('hover-text-ne');
  const hoverTextNW = document.getElementById('hover-text-nw');
  const hoverTextSW = document.getElementById('hover-text-sw');
  const hoverTextSE = document.getElementById('hover-text-se');

  const labelNE = document.getElementById('label-ne');
  const labelNW = document.getElementById('label-nw');
  const labelSE = document.getElementById('label-se');
  const labelSW = document.getElementById('label-sw');

  const questionTitle = document.getElementById('question-title');
  const questionSub   = document.getElementById('question-sub');

  let stepIndex = 0;
  const selections = {};

  // quadrant mapping (positions + hover image + label element + rotation)
  // angles chosen so labels follow circular arc and face outward as requested
  // 오류 수정: hover 이미지는 이미 올바른 각도로 디자인되어 있으므로 rotate 제거
  const quadrants = [
    { key:'ne', angle:-45,  rotate:45,  hover: hoverNE, labelEl: labelNE }, // index 0 -> NE
    { key:'nw', angle:-135, rotate:-45, hover: hoverNW, labelEl: labelNW }, // index 1 -> NW
    { key:'se', angle:45,   rotate:-45, hover: hoverSE, labelEl: labelSE }, // index 2 -> SE
    { key:'sw', angle:135,  rotate:45,  hover: hoverSW, labelEl: labelSW }  // index 3 -> SW
  ];

  // utils: load intrinsic image size
  function loadIntrinsic(el){
    return new Promise(resolve=>{
      if(!el) return resolve({w:100,h:100});
      if(el.complete && el.naturalWidth) return resolve({w:el.naturalWidth,h:el.naturalHeight});
      el.addEventListener('load', function onl(){ el.removeEventListener('load', onl); resolve({w:el.naturalWidth,h:el.naturalHeight}); });
      el.addEventListener('error', function one(){ el.removeEventListener('error', one); resolve({w:200,h:200}); });
    });
  }

  // layout function (sizes images, places overlay, positions labels)
  async function layoutAll(){
    const intr = await Promise.all([
      loadIntrinsic(imgLine), loadIntrinsic(imgPlate), loadIntrinsic(imgInner), loadIntrinsic(imgCenter),
      loadIntrinsic(hoverNE), loadIntrinsic(hoverNW), loadIntrinsic(hoverSE), loadIntrinsic(hoverSW)
    ]);
    const [ln,pl,inr,cn,hNE,hNW,hSE,hSW] = intr;

    const screenW = window.innerWidth;
    const screenH = window.innerHeight;

    // Make line fill horizontally (user wanted line to fit width) with margin
    const LINE_FILL_RATIO = 0.94;
    let targetLinePx = Math.round(screenW * LINE_FILL_RATIO);

    // scale based on line intrinsic width; cap by height
    let scale = targetLinePx / Math.max(1, ln.w);
    if (ln.h * scale > screenH * 0.92) scale = (screenH * 0.92) / ln.h;
    scale = Math.max(0.01, scale);

    // apply sizes to base images
    const imgs = { line: imgLine, plate: imgPlate, inner: imgInner, center: imgCenter };
    const intrMap = { line: ln, plate: pl, inner: inr, center: cn };
    Object.keys(imgs).forEach(k=>{
      const el = imgs[k], info = intrMap[k];
      if(!el || !info) return;
      el.style.width = Math.round(info.w * scale) + 'px';
      el.style.height = Math.round(info.h * scale) + 'px';
      el.style.left = '50%';
      el.style.top  = '50%';
      el.style.transform = 'translate(-50%,-50%)';
    });

    // hover images same scale & center
    const hoverMap = { ne: hNE, nw: hNW, se: hSE, sw: hSW };
    [{k:'ne',el:hoverNE},{k:'nw',el:hoverNW},{k:'se',el:hoverSE},{k:'sw',el:hoverSW}].forEach(item=>{
      const el = item.el, info = hoverMap[item.k];
      if(!el || !info) return;
      el.style.width = Math.round(info.w * scale * 1.013) + 'px';
      el.style.height = Math.round(info.h * scale * 1.013) + 'px';
      el.style.left = '50%';
      el.style.top  = '50%';
      el.style.transform = 'translate(-50%,-50%)';
      el.classList.remove('is-active');
    });

    // overlay sizing: roughly line's displayed width; viewBox fixed at 800
    const displayedLineW = Math.round(ln.w * scale);
    const overlayPx = Math.min(displayedLineW, Math.round(Math.min(screenW, screenH) * 0.94));
    overlay.style.width = overlayPx + 'px';
    overlay.style.height = overlayPx + 'px';
    overlay.style.left = '50%';
    overlay.style.top  = '50%';
    overlay.style.transform = 'translate(-50%,-50%)';
    overlay.setAttribute('viewBox','0 0 800 800');

    // compute plate/inner bounds to place labels between them
    const plateRect = imgPlate.getBoundingClientRect();
    const innerRect = imgInner.getBoundingClientRect();
    const containerRect = container.getBoundingClientRect();
    const cx = containerRect.left + containerRect.width/2;
    const cy = containerRect.top  + containerRect.height/2;
    const r_plate = Math.max(plateRect.width, plateRect.height)/2;
    const r_inner = Math.max(innerRect.width, innerRect.height)/2;

    // target radius between inner and plate (factor controls closeness to plate)
    const factor = 0.72;
    const r_target = r_inner + (r_plate - r_inner) * factor;

    // small global vertical adjustment (user asked to move question down; here we may nudge labels slightly)
    const globalYOffset = Math.round(screenH * 0.02); // positive => down; negative => up

    // per-quadrant fine tune (lower quadrants move up slightly)
    const deltaMap = { ne:0, nw:0, se:-Math.round(screenH*0.035), sw:-Math.round(screenH*0.04) };

    // place labels and images according to current step's options mapped to quadrants (index order => NE, NW, SE, SW)
    const step = steps[stepIndex];
    if (!step) return;
    for (let i=0;i<4;i++){
      const q = quadrants[i]; // quadrants order NE,NW,SE,SW
      const opt = step.options[i];
      const el = q.labelEl;
      const angle = q.angle * Math.PI/180;
      const sx = cx + Math.cos(angle) * r_target;
      const sy = cy + Math.sin(angle) * r_target + globalYOffset + (deltaMap[q.key]||0);
      el.style.left = (sx - containerRect.left) + 'px';
      el.style.top  = (sy - containerRect.top) + 'px';
      el.style.transform = `translate(-50%,-50%) rotate(${q.rotate}deg)`;
      el.style.zIndex = 1200;
      el.textContent = opt ? opt.label : '';
      el.setAttribute('data-value', opt ? opt.value : '');

      // 중앙 이미지 표시 (첫 번째 옵션이 있을 때만)
      if (i === 0 && opt) {
        const centerImgEl = document.getElementById('centerImage');
        if (centerImgEl) {
          // 내부 원의 크기에 맞춰 중앙 이미지 크기 설정
          const centerImageSize = r_inner * 2.0; // 내부 원 전체를 채우도록
          centerImgEl.style.width = centerImageSize + 'px';
          centerImgEl.style.height = centerImageSize + 'px';
          centerImgEl.style.display = 'block';
        }
      }

      // 호버 텍스트 위치 설정 (각 사분면 안에 배치) - 모든 단계에 대해
      for(let step = 0; step < 4; step++) {
        const hoverTextEl = document.getElementById(`hover-text-${q.key}-step${step}`);
        if (hoverTextEl) {
          const textAngle = q.angle * Math.PI/180;
          const textRadius = r_target * 0.4; // 라벨보다 안쪽, 중앙보다는 바깥쪽
          const textX = cx + Math.cos(textAngle) * textRadius;
          const textY = cy + Math.sin(textAngle) * textRadius + globalYOffset + (deltaMap[q.key]||0);
          hoverTextEl.style.left = (textX - containerRect.left) + 'px';
          hoverTextEl.style.top = (textY - containerRect.top) + 'px';
          hoverTextEl.style.transform = `translate(-50%,-50%) rotate(${q.rotate}deg)`;
          hoverTextEl.style.zIndex = 1160;
        }
      }
    }

    buildHitsForStep(step.options);
  }

  // build overlay hit sectors and wire events for the current step
  function buildHitsForStep(options){
    // overlay viewBox center 400,400; radius smaller than full to sit inside graphic
    const cx = 400, cy = 400;
    const r = Math.floor(400 * 0.82);

    // quadrant arcs in the same order NE,NW,SE,SW mapped to options indices 0..3
    // 모든 사분면을 동일한 크기(90도)로 설정, 각도 재조정
    const sectorDefs = [
      { id:'hit-ne', a0:-Math.PI/2,   a1: 0,           idx:0, quad:'ne' }, // NE: -90도 ~ 0도 (90도)
      { id:'hit-nw', a0: Math.PI,     a1: 3*Math.PI/2, idx:1, quad:'nw' }, // NW: 180도 ~ 270도 (90도)
      { id:'hit-se', a0: 0,           a1: Math.PI/2,   idx:2, quad:'se' }, // SE: 0도 ~ 90도 (90도)
      { id:'hit-sw', a0: Math.PI/2,   a1: Math.PI,     idx:3, quad:'sw' }  // SW: 90도 ~ 180도 (90도)
    ];

    // clear existing
    hitsGroup.innerHTML = '';

    sectorDefs.forEach(def=>{
      // compute arc endpoints in viewBox coords
      const x1 = cx + r*Math.cos(def.a0), y1 = cy + r*Math.sin(def.a0);
      const x2 = cx + r*Math.cos(def.a1), y2 = cy + r*Math.sin(def.a1);
      const large = (Math.abs(def.a1 - def.a0) > Math.PI) ? 1 : 0;
      const d = `M ${cx} ${cy} L ${x1} ${y1} A ${r} ${r} 0 ${large} 1 ${x2} ${y2} Z`;

      const p = document.createElementNS('http://www.w3.org/2000/svg','path');
      p.setAttribute('d', d);
      p.setAttribute('id', def.id);
      p.setAttribute('class', 'hit');
      p.setAttribute('tabindex','0');

      // bind dataset value from options[idx]
      const opt = options[def.idx];
      if (opt) p.dataset.value = opt.value;
      else p.dataset.value = '';

      // hover handlers: show quadrant hover image immediately; clear on out
      p.addEventListener('pointerover', ()=>{
        hideAllHover();
        const q = def.quad;
        getHoverByQuad(q).classList.add('is-active');
        getHoverTextByQuad(q).style.display = 'flex';
      });
      p.addEventListener('pointerout', ()=>{
        hideAllHover();
      });
      p.addEventListener('focus', ()=>{
        hideAllHover();
        getHoverByQuad(def.quad).classList.add('is-active');
        getHoverTextByQuad(def.quad).style.display = 'flex';
      });
      p.addEventListener('blur', ()=>{
        hideAllHover();
      });

      // click: register selection for current step, move to next
      p.addEventListener('click', (ev)=>{
        ev.stopPropagation();
        const val = p.dataset.value;
        if (val) {
          selections[steps[stepIndex].id] = val;
          console.log(`=== ${stepIndex + 1}단계 선택 완료 ===`);
          console.log(`단계 ID: ${steps[stepIndex].id}`);
          console.log(`선택된 값: ${val}`);
          console.log(`현재 selections:`, selections);
        }
        // advance step
        if (stepIndex < steps.length - 1) {
          stepIndex++;
          renderStep();
        } else {
          // last step selected -> go to instrument selection
          console.log('4단계 완료, 악기 선택으로 이동');
          showInstrumentSelection();
        }
      });

      // keyboard activation
      p.addEventListener('keydown', (ev)=>{
        if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); p.click(); }
      });

      hitsGroup.appendChild(p);
    });

    // ensure leaving overlay clears hover
    overlay.addEventListener('pointerleave', hideAllHover);
  }

  function getHoverByQuad(key){
    if (key === 'ne') return hoverNE;
    if (key === 'nw') return hoverNW;
    if (key === 'se') return hoverSE;
    return hoverSW;
  }

  function getHoverTextByQuad(key){
    const currentStep = stepIndex;
    const textId = `hover-text-${key}-step${currentStep}`;
    return document.getElementById(textId);
  }

  function hideAllHover(){
    [hoverNE, hoverNW, hoverSE, hoverSW].forEach(h=> h && h.classList.remove('is-active'));
    
    // 모든 단계의 모든 사분면 텍스트 숨기기
    for(let step = 0; step < 4; step++) {
      ['ne', 'nw', 'se', 'sw'].forEach(quad => {
        const textEl = document.getElementById(`hover-text-${quad}-step${step}`);
        if(textEl) textEl.style.display = 'none';
      });
    }
  }

  // 악기 선택 관련 변수
  const instrumentGrid = document.getElementById('instrumentGrid');
  let selectedInstruments = [];
  const maxSelections = 3;
  let isInstrumentMode = false;

  // 악기 선택 화면 표시
  function showInstrumentSelection() {
    isInstrumentMode = true;
    
    // 라디얼 UI 숨기기
    container.style.display = 'none';
    
    // 악기 그리드 표시
    instrumentGrid.style.display = 'grid';
    
    // 질문 텍스트 변경
    questionTitle.textContent = '어떤 악기를 특히 좋아하나요?';
    questionSub.textContent = '3개까지 고를 수 있어요';
    
    // 진행 표시기 업데이트 (5단계)
    updateProgressIndicator(4);
    
    // 이전 버튼 추가
    addBackButton();
    
    // 완료 버튼 추가
    addCompleteButton();
    
    // 악기 선택 이벤트 리스너 추가
    setupInstrumentSelection();
  }

  // 이전 버튼 추가 (악기 선택 화면용)
  function addBackButton() {
    // 기존 이전 버튼 제거
    const existingBack = document.getElementById('btnBackInstrument');
    if(existingBack) existingBack.remove();

    const backImg = document.createElement('img');
    backImg.src = 'asset/back-btn.svg';
    backImg.id = 'btnBackInstrument';
    backImg.alt = '이전';
    backImg.style.position = 'absolute';
    backImg.style.left = '5vw';
    backImg.style.top = '100%';
    backImg.style.width = '3vw';
    backImg.style.cursor = 'pointer';
    backImg.style.zIndex = '1400';
    backImg.style.pointerEvents = 'auto'; // 부모의 pointer-events: none을 무시
    
    backImg.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      console.log('악기 선택 이전 버튼 클릭됨, 현재 stepIndex:', stepIndex);
      
      // 악기 선택 화면에서 나가기
      isInstrumentMode = false;
      container.style.display = 'block';
      instrumentGrid.style.display = 'none';
      
      // 기존 버튼들 제거
      const existingComplete = document.getElementById('btnComplete');
      if(existingComplete) existingComplete.remove();
      if(backImg) backImg.remove();
      
      // 4단계로 돌아가기 (마지막 라디얼 단계)
      stepIndex = 3;
      console.log('4단계로 돌아감, 새로운 stepIndex:', stepIndex);
      renderStep();
    });
    
    document.querySelector('.question').appendChild(backImg);
  }

  // 완료 버튼 추가
  function addCompleteButton() {
    // 기존 완료 버튼 제거
    const existingComplete = document.getElementById('btnComplete');
    if(existingComplete) existingComplete.remove();

    const completeImg = document.createElement('img');
    completeImg.src = 'asset/done-btn.svg';
    completeImg.id = 'btnComplete';
    completeImg.alt = '완료';
    completeImg.style.position = 'absolute';
    completeImg.style.left = 'calc(5vw + 8vw)'; // 이전 버튼과 겹치지 않게
    completeImg.style.top = '100%';
    completeImg.style.width = '3vw';
    completeImg.style.cursor = 'pointer';
    completeImg.style.zIndex = '1400';
    completeImg.style.opacity = '0.5'; // 비활성화 상태
    completeImg.style.pointerEvents = 'auto'; // 부모의 pointer-events: none을 무시
    
    completeImg.addEventListener('click', () => {
      if (selectedInstruments.length > 0) {
        selections.instruments = selectedInstruments;
        console.log('=== app.js 최종 selections 저장 ===');
        console.log('selections 객체:', selections);
        console.log('selections 키들:', Object.keys(selections));
        
        const jsonString = JSON.stringify(selections);
        console.log('저장할 JSON 문자열:', jsonString);
        
        localStorage.setItem('portatoSelections', jsonString);
        
        // 저장 확인
        const saved = localStorage.getItem('portatoSelections');
        console.log('저장 후 확인:', saved);
        
        console.log('result.html로 이동합니다...');
        // 결과 페이지로 이동
        location.href = 'result.html';
      } else {
        console.warn('선택된 악기가 없습니다. 악기를 선택해주세요.');
      }
    });
    
    document.querySelector('.question').appendChild(completeImg);
  }

  // 악기 영문명 -> 한글명 매핑
  const instrumentNameMap = {
    'violin': '바이올린',
    'viola': '비올라',
    'cello': '첼로',
    'bass': '콘트라베이스',
    'clarinet': '클라리넷',
    'flute': '플룻',
    'trumpet': '트럼펫',
    'trombone': '트럼본',
    'horn': '호른'
  };

  // 악기 선택 이벤트 설정
  function setupInstrumentSelection() {
    const instrumentItems = instrumentGrid.querySelectorAll('.instrument-item');
    
    instrumentItems.forEach(item => {
      // 클릭 이벤트
      item.addEventListener('click', () => {
        const instrumentEn = item.dataset.instrument;
        const instrumentKo = instrumentNameMap[instrumentEn] || instrumentEn;
        
        if (item.classList.contains('selected')) {
          // 선택 해제
          item.classList.remove('selected');
          selectedInstruments = selectedInstruments.filter(inst => inst !== instrumentKo);
        } else {
          // 선택
          if (selectedInstruments.length < maxSelections) {
            item.classList.add('selected');
            selectedInstruments.push(instrumentKo);
          } else {
            alert(`최대 ${maxSelections}개까지만 선택할 수 있습니다.`);
            return;
          }
        }
        
        // 완료 버튼 상태 업데이트
        updateCompleteButton();
        console.log('선택된 악기들:', selectedInstruments);
      });

      // 호버 이벤트는 CSS로 처리하므로 제거
    });
  }

  // 완료 버튼 상태 업데이트
  function updateCompleteButton() {
    const completeImg = document.getElementById('btnComplete');
    if (completeImg) {
      if (selectedInstruments.length > 0) {
        completeImg.style.opacity = '1'; // 활성화
        completeImg.style.cursor = 'pointer';
      } else {
        completeImg.style.opacity = '0.5'; // 비활성화
        completeImg.style.cursor = 'not-allowed';
      }
    }
  }

  // 진행 표시기 업데이트
  function updateProgressIndicator(currentStep) {
    const progressDots = document.querySelectorAll('.progress-dot');
    progressDots.forEach((dot, index) => {
      if (index <= currentStep) {
        dot.classList.add('active');
      } else {
        dot.classList.remove('active');
      }
    });
  }

  // render step: update question text and relayout
// 질문 컨테이너 아래 이전 버튼 이미지 추가
function renderStep() {
  const step = steps[stepIndex];
  questionTitle.textContent = step.title;
  questionSub.textContent = step.hint || '';

  // 진행 표시기 업데이트
  updateProgressIndicator(stepIndex);

  // 기존 back 이미지 제거
  const existingBack = document.getElementById('btnBack');
  if(existingBack) existingBack.remove();

  if(stepIndex > 0){
    const backImg = document.createElement('img');
    backImg.src = 'asset/back-btn.svg';
    backImg.id = 'btnBack';
    backImg.alt = '이전';
    backImg.style.position = 'absolute';
    backImg.style.left = '5vw';
    backImg.style.top = '100%';
    backImg.style.width = '3vw';
    backImg.style.cursor = 'pointer';
    backImg.style.zIndex = '1400';
    backImg.style.pointerEvents = 'auto'; // 부모의 pointer-events: none을 무시
    
    backImg.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      console.log('이전 버튼 클릭됨, 현재 stepIndex:', stepIndex);
      
      // 이전 단계로 이동
      if (stepIndex > 0) {
        stepIndex--;
        console.log('이전 단계로 이동, 새로운 stepIndex:', stepIndex);
        renderStep();
      }
    });
    
    document.querySelector('.question').appendChild(backImg);
  }

  layoutAll();
}

  // initial render + responsive
  window.addEventListener('load', ()=> { renderStep(); });
  window.addEventListener('resize', debounce(()=> layoutAll(), 120));

  // small helper
  function debounce(fn, wait){ let t; return function(){ clearTimeout(t); t = setTimeout(()=> fn.apply(this, arguments), wait); }; }
})();