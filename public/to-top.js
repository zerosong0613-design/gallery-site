// 한 화면 넘게 내려가면 '맨 위로' 버튼을 보여 준다.
const button = document.getElementById('to-top');

const update = () => {
  button.hidden = window.scrollY < window.innerHeight;
};

button.addEventListener('click', () => {
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  window.scrollTo({ top: 0, behavior: calm ? 'auto' : 'smooth' });
  // 버튼이 사라져도 키보드·화면낭독기의 위치가 맨 위에서 이어지게 한다.
  document.body.focus({ preventScroll: true });
});

addEventListener('scroll', update, { passive: true });
addEventListener('resize', update);
update();
