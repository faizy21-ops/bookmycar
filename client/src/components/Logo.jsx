import { Zap } from 'lucide-react';

export default function Logo() {
  return (
    <>
      <span className="brand-mark"><Zap size={16} fill="currentColor" strokeWidth={1.5} /></span>
      <span>BookMy<b>Car</b></span>
    </>
  );
}
