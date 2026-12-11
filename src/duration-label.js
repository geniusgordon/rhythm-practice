const durationNames={1:'全音符',2:'二分音符',4:'四分音符',8:'八分音符',16:'十六分音符',32:'三十二分音符',64:'六十四分音符'};
export const durationLabel=(denominator,dots=0)=>`${['','附點','雙附點'][dots]}${durationNames[denominator]}`;
