import React from 'react';

export const FilmIcon: React.FC<React.SVGProps<SVGSVGElement>> = (props) => (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" {...props}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 4.5a3 3 0 0 0-3 3v9a3 3 0 0 0 3 3h15a3 3 0 0 0 3-3v-9a3 3 0 0 0-3-3h-15Z" />
        <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75h6" />
        <path strokeLinecap="round" strokeLinejoin="round" d="M12 9.75v6" />
        <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 6v12m16.5-12v12" />
    </svg>
);
