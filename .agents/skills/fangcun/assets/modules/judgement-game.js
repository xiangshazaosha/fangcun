/* C41: lesson-independent judgement game. No model evaluation or remote state. */
(function(global) {
  'use strict';
  function create({root, questions, roundCount = 3, randomize = true}) {
    if (!root || !Array.isArray(questions) || !questions.length) throw new Error('Game requires root and questions');
    const ids = new Set();
    for (const q of questions) {
      if (!q.id || ids.has(q.id) || !q.prompt || !Array.isArray(q.options) ||
          q.options.length !== 3 || !Number.isInteger(q.answer) || q.answer < 0 ||
          q.answer > 2 || !q.explanation) throw new Error('Invalid question: ' + q.id);
      ids.add(q.id);
    }
    const find = name => {
      const e = root.querySelector(`[data-game="${name}"]`);
      if (!e) throw new Error('Missing game element: ' + name);
      return e;
    };
    const status = find('status'), topic = find('topic'), prompt = find('prompt');
    const feedbackTitle = find('feedback-title'), feedback = find('feedback');
    const evidence = root.querySelector('[data-game="evidence"]');
    const advance = find('next'), replay = find('reset');
    const choices = [...root.querySelectorAll('[data-choice]')];
    if (choices.length !== 3) throw new Error('Exactly three choices required');
    let order, index, selected, score, finished, answers, lastOrder = '';
    const handlers = [];
    function on(button, handler) {
      button.addEventListener('click', handler);
      handlers.push([button, handler]);
    }
    function draw() {
      const q = order[index], answered = selected !== null;
      root.dataset.gameState = finished ? 'finished' : answered ? 'answered' : 'question';
      root.dataset.questionIndex = questions.indexOf(q);
      status.textContent = finished ? `本轮答对 ${score} / ${order.length} 题` :
        `第 ${index + 1} / ${order.length} 题 · 已答对 ${score} 题`;
      topic.textContent = finished ? '本轮回顾' : q.topic;
      prompt.textContent = finished ? (score === order.length ? '全部答对' : '再看一次判断依据') : q.prompt;
      choices.forEach((button, i) => {
        button.querySelector('[data-choice-text]').textContent = q.options[i];
        button.hidden = finished;
        button.disabled = finished || answered;
        button.classList.toggle('chosen', !finished && selected === i);
        button.classList.toggle('correct', !finished && answered && i === q.answer);
        button.classList.toggle('incorrect', !finished && selected === i && i !== q.answer);
        button.setAttribute('aria-pressed', String(!finished && selected === i));
      });
      advance.disabled = finished || !answered;
      advance.hidden = finished;
      advance.textContent = index === order.length - 1 ? '查看结果 →' : '下一题 →';
      replay.textContent = finished ? '再玩一轮' : '重新开始';
      if (evidence) evidence.textContent = !finished && answered && q.evidence ? '依据 · ' + q.evidence : '';
      if (finished) {
        const missed = [...new Set(answers.filter(a => !a.correct).map(a => a.topic))];
        feedbackTitle.textContent = missed.length ? '建议复习' : '挑战完成';
        feedback.textContent = missed.length ? missed.join('、') : '试着用自己的话，解释每个选择的理由。';
      } else if (answered) {
        const letter = 'ABC'[q.answer];
        feedbackTitle.textContent = selected === q.answer ? `判断正确 · 答案 ${letter}` :
          `你选了 ${'ABC'[selected]} · 正确答案是 ${letter}`;
        feedback.textContent = q.explanation;
      } else {
        feedbackTitle.textContent = '请选择一项';
        feedback.textContent = '每题只能提交一次，作答后查看解析。';
      }
    }
    function choose(i) {
      if (finished || selected !== null || !Number.isInteger(i) || i < 0 || i > 2) return;
      selected = i;
      const q = order[index], correct = i === q.answer;
      if (correct) score++;
      answers.push({id: q.id, topic: q.topic, selected: i, correct});
      draw();
    }
    function next() {
      if (finished || selected === null) return;
      if (index === order.length - 1) finished = true;
      else { index++; selected = null; }
      draw();
    }
    function reset() {
      const pool = [...questions];
      if (randomize) for (let i = pool.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [pool[i], pool[j]] = [pool[j], pool[i]];
      }
      const count = Math.min(Math.max(1, Math.trunc(roundCount)), pool.length);
      order = pool.slice(0, count);
      if (randomize && pool.length > 1 && order.map(q => q.id).join('|') === lastOrder) {
        pool.push(pool.shift());
        order = pool.slice(0, count);
      }
      lastOrder = order.map(q => q.id).join('|');
      index = 0; selected = null; score = 0; finished = false; answers = [];
      draw();
    }
    // Only explicit user activation moves focus; initialization must not steal it.
    choices.forEach((button, i) => on(button, () => { choose(i); advance.focus?.(); }));
    on(advance, () => { next(); (finished ? replay : prompt).focus?.(); });
    on(replay, () => { reset(); prompt.focus?.(); });
    reset();
    return {
      choose, next, reset,
      getState: () => ({index, selected, score, finished, answers: answers.map(a => ({...a})),
        questionId: order[index].id, correctAnswer: order[index].answer, order: order.map(q => q.id)}),
      destroy: () => handlers.forEach(([button, handler]) => button.removeEventListener('click', handler))
    };
  }
  global.FangcunJudgementGame = {create};
})(window);
