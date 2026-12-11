export const DENOMINATORS = Object.freeze([1, 2, 4, 8, 16, 32, 64]);
export const METERS = Object.freeze(['2/2','3/2','4/2','2/4','3/4','4/4','5/4','6/4','7/4','2/8','3/8','4/8','5/8','6/8','7/8','9/8','12/8']);
export const LIMITS = Object.freeze({ measures:4096, leaves:8192, groups:1024, nodes:16384, fragments:32768 });
const gcd = (a, b) => { while (b) [a,b] = [b,a%b]; return a; };
const safe = n => { if (!Number.isSafeInteger(n)) throw Error('時間分數超過精確運算上限'); return n; };
export function fraction(numerator, denominator = 1) {
  if (!Number.isSafeInteger(numerator) || numerator < 0 || !Number.isSafeInteger(denominator) || denominator <= 0) throw Error('無效的時間分數');
  const divisor = gcd(numerator,denominator);
  return { numerator:numerator/divisor, denominator:denominator/divisor };
}
export const value = f => f.numerator/f.denominator;
export function add(a,b) {
  const common=gcd(a.denominator,b.denominator);
  return fraction(safe(safe(a.numerator*(b.denominator/common))+safe(b.numerator*(a.denominator/common))),safe((a.denominator/common)*b.denominator));
}
export function subtract(a,b) {
  const common=gcd(a.denominator,b.denominator);
  return fraction(safe(safe(a.numerator*(b.denominator/common))-safe(b.numerator*(a.denominator/common))),safe((a.denominator/common)*b.denominator));
}
export function multiply(a,b) {
  const x=gcd(a.numerator,b.denominator), y=gcd(b.numerator,a.denominator);
  return fraction(safe((a.numerator/x)*(b.numerator/y)),safe((a.denominator/y)*(b.denominator/x)));
}
export function divide(a,b) {
  if (!b.numerator) throw Error('時間分數不可除以零');
  return multiply(a,fraction(b.denominator,b.numerator));
}
export function compare(a,b) {
  // Continued fractions avoid overflowing cross-products during comparisons.
  let an=a.numerator, ad=a.denominator, bn=b.numerator, bd=b.denominator, sign=1;
  for (;;) {
    const ai=Math.floor(an/ad), bi=Math.floor(bn/bd);
    if (ai!==bi) return sign*(ai<bi ? -1:1);
    const ar=an%ad, br=bn%bd;
    if (!ar || !br) return ar===br ? 0:sign*(!ar ? -1:1);
    [an,ad,bn,bd]=[ad,ar,bd,br]; sign=-sign;
  }
}
export const equal = (a,b) => compare(a,b)===0;
export function noteDuration(denominator, dots=0) {
  if (!DENOMINATORS.includes(denominator) || !Number.isInteger(dots) || dots<0 || dots>2) throw Error('不支援的音符時值');
  return fraction(4*(2**(dots+1)-1),denominator*2**dots);
}
export function meterDefaults(numerator=4, denominator=4) {
  validateMeter({numerator,denominator});
  const compound=denominator===8 && [6,9,12].includes(numerator);
  let grouping=Array(numerator).fill(1);
  if (compound) grouping=Array(numerator/3).fill(3);
  else if (denominator===8 && numerator===5) grouping=[2,3];
  else if (denominator===8 && numerator===7) grouping=[2,2,3];
  return {meter:{numerator,denominator}, grouping, tempoUnit:fraction(compound?12:4,denominator)};
}
export function validateMeter(meter) {
  if (!meter || !Number.isInteger(meter.numerator) || meter.numerator<1 || meter.numerator>32 || ![2,4,8,16].includes(meter.denominator)) throw Error('拍號分子須為 1–32，分母須為 2、4、8、16');
}
export function barLength(score) {
  validateMeter(score.meter);
  return fraction(score.meter.numerator*4,score.meter.denominator);
}
export function cycleLength(score) {
  if (!Number.isInteger(score.measures) || score.measures<1 || score.measures>LIMITS.measures) throw Error(`小節數須為 1–${LIMITS.measures}`);
  return multiply(barLength(score),fraction(score.measures));
}
export function validateTiming(score) {
  cycleLength(score);
  if(score.feel!==undefined && !['straight','swing'].includes(score.feel))throw Error('不支援的演奏方式');
  if(score.feel==='swing' && (score.meter.denominator!==4 || ![2,3,4].includes(score.meter.numerator)))throw Error('Swing 2:1 目前支援 2/4、3/4、4/4；請先切回 Straight 再更換拍號');
  if (!Array.isArray(score.grouping) || !score.grouping.length || score.grouping.length>score.meter.numerator || [...score.grouping].some(n=>!Number.isInteger(n)||n<1) || score.grouping.reduce((sum,n)=>sum+n,0)!==score.meter.numerator) throw Error('重音分組總和須等於拍號分子');
  const unit=score.tempoUnit;
  if (!unit || !Number.isSafeInteger(unit.numerator) || !Number.isSafeInteger(unit.denominator) || unit.numerator<=0 || unit.denominator<=0 || !DENOMINATORS.some(d=>[0,1,2].some(dots=>equal(noteDuration(d,dots),unit)))) throw Error('請選有效的 BPM 音符單位');
  return score;
}
