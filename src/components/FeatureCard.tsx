import type { IconType } from 'react-icons';

interface FeatureCardProps {
  feature: {
    title: string;
    details: string;
    icon: IconType;
    tags: string[];
  };
}

export default function FeatureCard({ feature }: FeatureCardProps) {
  const { icon: Icon, title, details } = feature;

  return (
    <div className="text-center bg-gradient-to-b from-blue-50 to-white py-8 rounded-lg">
      <div className="my-8 mx-auto flex justify-center text-blue-600">
        <Icon size="50px" />
      </div>
      <h4 className="text-xl font-bold mb-2">{title}</h4>
      <p className="text-gray-600">{details}</p>
    </div>
  );
}
