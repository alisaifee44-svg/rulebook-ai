import {review} from './review.mjs';
self.onmessage=({data})=>self.postMessage(review(data));
