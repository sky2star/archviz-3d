import { vllmPaper } from './vllm-pagedattention.js';
import { splitwisePaper } from './splitwise-isca24.js';
import { pondPaper } from './pond-asplos23.js';

export const BUILTIN_PAPERS = [
  vllmPaper,
  splitwisePaper,
  pondPaper
];
