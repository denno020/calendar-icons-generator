import React from 'react';
import { FaExternalLinkAlt, FaReddit } from 'react-icons/fa';
import Analytics from '../utilities/Analytics';

function saveInitiator() {
  Analytics.FireEvent('Visit Community', {
    category: 'general',
    label: 'Landing'
  });
}

export const JoinCommunityButton = () => {
  return (
    <a
      onClick={saveInitiator}
      href="https://www.reddit.com/r/CalendarIcons/"
      className="inline-flex items-center justify-center gap-2 bg-orange-600 hover:bg-orange-700 text-white font-medium py-2 px-4 rounded-md transition-colors w-full"
      target="_blank"
      rel="nofollow noopener noreferrer"
    >
      <FaReddit size={20} />
      <span>Join Community</span>
      <FaExternalLinkAlt size={14} />
    </a>
  );
};
