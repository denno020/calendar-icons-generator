import React from 'react';
import Analytics from '../../utilities/Analytics';

export const Donation = () => {
    return (
        <div className="mt-4 text-center">
            <a
                href="https://www.paypal.me/lukedenton20/5"
                className="inline-flex flex-col items-center hover:opacity-80 transition-opacity"
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => Analytics.FirePaypalMeInteraction()}
            >
                <span className="block text-sm text-gray-600 mb-2">
                    Found this tool useful? Please consider supporting development
                </span>
                <img
                    src="https://www.paypalobjects.com/webstatic/mktg/Logo/pp-logo-100px.png"
                    className="h-8"
                    alt="PayPal Logo"
                />
            </a>
        </div>
    );
};
