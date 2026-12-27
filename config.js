const config = {
  passedAttribute: 'ourtube-filter-passed',
  channelSelector: '#channel-name, .ytd-channel-name, .yt-content-metadata-view-model__metadata-row a[href^="/@"]',
  descriptionSelector: '#description-text, .metadata-snippet-text',

  selectors: [
    'ytd-video-renderer',
    'ytd-channel-renderer',
    'ytd-playlist-renderer',
    'ytd-radio-renderer',
    'yt-lockup-view-model'
  ],

  titleSelectors: {
    channel: [
      '#channel-title',
      '#channel-name'
    ],

    default: [
      '#video-title',
      '#video-title-link',
      '#playlist-title',
      '.yt-lockup-metadata-view-model__title',
      '.shortsLockupViewModelHostMetadataTitle',
      '.shortsLockupViewModelHostOutsideMetadataTitle',
      'h3 a',
      'h3'
    ]
  }, 
};
