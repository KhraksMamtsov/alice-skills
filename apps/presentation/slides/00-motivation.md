<div class="eyebrow">Зачем</div>

# От `.js` к `.ts` — и что дальше?

<div class="slidev-code-wrapper">
<pre class="slidev-code manual-code try-catch"><code><span class="kw">try</span> <span class="p">{</span>
  <span class="cm">// ...</span>
<span class="p">}</span> <span class="kw">catch</span> <span class="p">(</span><span class="var">error</span><span class="p">:</span> <span class="shake">unknown</span><span class="p">)</span> <span class="p">{</span>
  <span class="cm">// ...</span>
<span class="p">}</span></code></pre>
</div>

<!--
Начинали с .js, перешли на .ts — у нас есть типы, казалось бы, всё хорошо.

- аргументы, результаты, модели данных — всё типизировано
- но try { … } catch (error: unknown) { … }
- что именно может упасть, по сигнатуре функции не узнать
- какие зависимости нужны функции — тоже: они спрятаны в импортах и глобалах
- как же так, ведь всё типизировано?
-->
