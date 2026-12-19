import React from 'react';
import appConfig from '../../../application-config';

export const Footer = () => {
    return (
        <footer className="bg-gray-100 text-gray-600 text-sm py-4 px-6 fixed bottom-0 left-0 right-0 md:relative md:bg-white md:border-t md:border-gray-200 flex flex-col md:flex-row justify-between items-center gap-2">
            <div>
                <a
                    className="text-teal-600 hover:underline"
                    href="https://www.notion.so/denton/4506da3b95124f47aac430efb94aea9e?v=5407c985993b4d81ba065147ea372325"
                    target="_blank"
                    rel="noreferrer"
                >
                    Version {appConfig.version}
                </a>
            </div>
            <div>
                Suggestions or Issues?{' '}
                <a className="text-teal-600 hover:underline" href="mailto:calendariconsgenerator@gmail.com">
                    Please email me
                </a>
            </div>
            <div>Created by Luke Denton</div>
        </footer>
    );
};
