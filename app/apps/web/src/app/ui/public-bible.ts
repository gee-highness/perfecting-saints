import { Component } from '@angular/core';
import { BibleEmbedComponent } from './bible-embed';

/** Public Bible page: /bible?ref=PSA.23 — rendered inside PublicLayout so the site nav stays available.
 *  The reader itself (iframe) fills all of the remaining viewport height, in embed mode with no notes sync. */
@Component({
  selector: 'app-public-bible',
  standalone: true,
  imports: [BibleEmbedComponent],
  template: `<app-bible-embed title="Bible" [publicMode]="true"></app-bible-embed>`,
})
export class PublicBiblePage {}
