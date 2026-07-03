import React from "react"
import Image from "next/image"

const FeatureSquare: React.FC<models.IFeatureProps> = ({
  image,
  title,
  description,
}) => {
  return (
    <div className="mb-4">
      {image !== "" && (
        <Image
          src={image}
          alt="Feature Square"
          width={450}
          height={690}
          className="mb-4 h-[225px] w-full rounded-lg object-cover object-top lg:h-[250px]"
        />
      )}
      <h3 className="mb-2 text-xl font-medium">{title}</h3>
      <p className="text-muted-foreground">{description}</p>
    </div>
  )
}

export default FeatureSquare
