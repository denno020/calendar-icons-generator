import React from 'react';

interface StepCardProps {
  id: string;
  title: string;
  description: string;
}

export default function StepCard({ id, title, description }: StepCardProps) {
  return (
    <div className="text-center">
      <h3 className="text-6xl font-bold mb-6">0{id}.</h3>
      <h4 className="text-2xl font-bold mb-6">{title}</h4>
      <p className="text-xl">{description}</p>
    </div>
  );
}
