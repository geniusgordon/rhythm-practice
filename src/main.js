import './style.css';

const app = document.querySelector('#app');
app.innerHTML = `
  <main class="shell">
    <header class="masthead"><a class="brand" href="/">拍間<span>BETWEEN BEATS</span></a><span class="edition">雙手節奏練習 / 01</span></header>
    <section class="intro"><p class="eyebrow">FIND YOUR OWN TIME</p><h1>讓雙手，<br><em>找到共同的拍點。</em></h1><p class="description">從簡單的拍點，到交錯的節奏。放慢速度，專心聽見每一次敲擊。</p></section>
    <section class="panel"><p class="eyebrow">練習工作台</p><h2>左右手・同一條時間軸</h2><p>節奏編輯器準備中。第一版支援休止符、三連音與持續循環。</p></section>
    <footer>不比快，只比上一次更準。<span>KEYBOARD RHYTHM STUDIO</span></footer>
  </main>`;
