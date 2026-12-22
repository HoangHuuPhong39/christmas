import type { CardDraft, RelationshipId } from '../types/christmas';

export interface RelationshipOption {
  id: RelationshipId;
  label: string;
}

export const RELATIONSHIP_OPTIONS: RelationshipOption[] = [
  { id: 'bo', label: 'Bố' },
  { id: 'me', label: 'Mẹ' },
  { id: 'anh', label: 'Anh' },
  { id: 'chi', label: 'Chị' },
  { id: 'em', label: 'Em' },
  { id: 'banbe', label: 'Bạn bè' },
  { id: 'khac', label: 'Khác (Tự nhập...)' },
];

function normalizeVietnamese(str: string): string {
  return str
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .trim();
}

function buildCustomRelationshipCard(
  name: string,
  rawCustom: string,
): CardDraft {
  const customLabel = rawCustom.trim() || 'người đặc biệt';
  const norm = normalizeVietnamese(customLabel);
  const displayName = name || 'bạn';

  // Romantic / Partner keywords
  if (
    /(nguoi yeu|ny\b|ban gai|ban trai|vo\b|chong\b|be yeu|nguoi thuong|honey|baby|bae)/.test(
      norm,
    )
  ) {
    return {
      passcode: '1010',
      passcodeHint: '',
      headline: `Gửi ${displayName} thương nhất`,
      recipient: displayName,
      message: `Giáng Sinh an lành nhé ${displayName} của anh! Ngoài kia mùa đông có lạnh đến mấy, chỉ cần nghĩ tới nụ cười của em là lòng anh đã thấy ấm áp vô cùng. Cảm ơn em vì đã ở bên và làm năm nay của anh trở nên thật đặc biệt. Chúc em luôn bình an, hạnh phúc và mãi thật vui bên anh nhé!`,
      sender: 'Anh Phong của em ❤️✨',
      trackId: 'christmas',
    };
  }

  // Crush keywords
  if (/(crush|thich|tham thuong|cam nang)/.test(norm)) {
    return {
      passcode: '1010',
      passcodeHint: '',
      headline: `Giáng Sinh thật ngọt ngào nhé, ${displayName}`,
      recipient: displayName,
      message: `Noel vui vẻ nha ${displayName}! Chẳng biết nói gì cho thật khéo, chỉ muốn chúc cậu một mùa Giáng Sinh thật bình an, ấm áp và luôn giữ nụ cười rạng rỡ khiến người đối diện xao xuyến như vậy. Mong mọi điều dịu dàng và tốt đẹp nhất sẽ luôn ở bên cậu mỗi ngày nhé!`,
      sender: 'Phong nè 🙈💛',
      trackId: 'christmas',
    };
  }

  // Teachers / Mentors
  if (/(thay|co giao|giao vien|giang vien|mentor)/.test(norm)) {
    return {
      passcode: '1010',
      passcodeHint: '',
      headline: `Kính chúc ${customLabel} ${displayName}`,
      recipient: `${customLabel} ${displayName}`,
      message: `Nhân dịp Giáng Sinh, em xin kính chúc ${customLabel} ${displayName} cùng gia đình một mùa lễ thật bình an, ấm áp và tràn đầy sức khỏe. Em luôn trân trọng những bài học và sự tận tâm của ${customLabel}. Chúc ${customLabel} luôn giữ mãi ngọn lửa nhiệt huyết và thật nhiều niềm vui ạ!`,
      sender: 'Học trò Phong 🎄✨',
      trackId: 'christmas',
    };
  }

  // Grandparents
  if (/(ong\b|ba\b|ong noi|ba noi|ong ngoai|ba ngoai)/.test(norm)) {
    return {
      passcode: '1010',
      passcodeHint: '',
      headline: `Kính gửi ${customLabel} ${displayName}`,
      recipient: `${customLabel} ${displayName}`,
      message: `Cháu chúc ${customLabel} một mùa Giáng Sinh thật ấm áp, bình an và thật nhiều sức khỏe ạ! Cháu luôn mong ${customLabel} lúc nào cũng vui vẻ, sống lâu trăm tuổi và sum vầy hạnh phúc bên con cháu mỗi độ đông về.`,
      sender: 'Cháu Phong 🥰🎄',
      trackId: 'christmas',
    };
  }

  // Relatives (chú, bác, cô, dì, cậu, mợ, thím, dượng)
  if (/(chu\b|bac\b|co\b|di\b|cau\b|mo\b|thim\b|duong\b)/.test(norm)) {
    return {
      passcode: '1010',
      passcodeHint: '',
      headline: `Chúc Mừng Giáng Sinh ${customLabel} ${displayName}`,
      recipient: `${customLabel} ${displayName}`,
      message: `Cháu chúc ${customLabel} ${displayName} cùng cả gia đình một mùa Giáng Sinh thật bình an, ấm áp và rộn rã tiếng cười ạ! Mong ${customLabel} luôn dồi dào sức khỏe, công việc thuận lợi và gặp thật nhiều may mắn trong năm mới sắp tới nhé!`,
      sender: 'Cháu Phong 😊🎄',
      trackId: 'christmas',
    };
  }

  // Colleagues / Boss
  if (/(dong nghiep|sep|cong ty|team|nhom)/.test(norm)) {
    return {
      passcode: '1010',
      passcodeHint: '',
      headline: `Giáng Sinh An Lành, ${displayName}!`,
      recipient: displayName,
      message: `Cảm ơn ${customLabel} ${displayName} vì đã luôn hỗ trợ và đồng hành tuyệt vời trong suốt thời gian qua! Chúc ${displayName} một kỳ nghỉ Giáng Sinh thật thư thái, ấm áp bên người thân và bứt phá thật rực rỡ với nhiều thành công mới nhé!`,
      sender: 'Phong 😊✨',
      trackId: 'christmas',
    };
  }

  // Close friend / Classmate / Roommate
  if (/(ban than|bestie|ban cung lop|ban cung phong|tri ky|ban cu)/.test(norm)) {
    return {
      passcode: '1010',
      passcodeHint: '',
      headline: `Merry Christmas ${displayName}!`,
      recipient: displayName,
      message: `Noel thật chill nha ${customLabel} ${displayName}! Cảm ơn vì đã luôn ở bên nghe kể đủ chuyện trên đời và cùng nhau tạo ra bao kỷ niệm vui. Chúc cậu mùa đông này luôn ấm áp, gặp thật nhiều điều may mắn và sớm hẹn nhau một bữa thật đã nhé!`,
      sender: 'Phong nè 😄🎁',
      trackId: 'christmas',
    };
  }

  // General warm personalized card for ANY custom relationship entered
  return {
    passcode: '1010',
    passcodeHint: '',
    headline: `Giáng Sinh An Lành, ${displayName}!`,
    recipient: `${customLabel} ${displayName}`,
    message: `Noel vui vẻ nhé ${displayName} (${customLabel} thật đặc biệt của Phong)! Chúc bạn cùng gia đình một mùa Giáng Sinh thật bình an, ấm áp và ngập tràn tiếng cười. Mong mọi điều dịu dàng, may mắn và những dự định bạn ấp ủ đều sẽ nở hoa rực rỡ trong năm mới nhé!`,
    sender: 'Phong 😊🎄',
    trackId: 'christmas',
  };
}

export function buildPersonalizedCard(
  rawName: string,
  relationship: RelationshipId,
  customRelationship = '',
): CardDraft {
  const name = rawName.trim();
  const displayName = name || 'bạn';

  switch (relationship) {
    case 'bo':
      return {
        passcode: '1010',
        passcodeHint: '',
        headline: name ? `Gửi Bố ${name} kính yêu` : 'Gửi Bố kính yêu',
        recipient: name ? `Bố ${name}` : 'Bố',
        message:
          'Giáng Sinh an lành nhé bố ơi! Con cảm ơn bố vì suốt thời gian qua luôn âm thầm lo lắng, che chở và làm chỗ dựa vững chắc nhất cho cả gia đình. Chúc bố mùa đông này thật nhiều sức khỏe, luôn vui vẻ, bình an và mãi đồng hành cùng con trên mọi chặng đường nhé!',
        sender: 'Con Phong 🎄💛',
        trackId: 'christmas',
      };

    case 'me':
      return {
        passcode: '1010',
        passcodeHint: '',
        headline: name ? `Gửi Mẹ ${name} yêu quý` : 'Gửi Mẹ yêu quý',
        recipient: name ? `Mẹ ${name}` : 'Mẹ',
        message:
          'Chúc mẹ yêu của con một mùa Giáng Sinh thật ấm áp, bình an và ngập tràn tiếng cười! Cảm ơn mẹ vì lúc nào cũng yêu thương, chăm sóc và dành những điều dịu dàng nhất cho con. Mong mẹ luôn khỏe mạnh, trẻ trung và hạnh phúc mỗi ngày bên gia đình mình nhé!',
        sender: 'Con Phong 🥰🎄',
        trackId: 'christmas',
      };

    case 'anh':
      return {
        passcode: '1010',
        passcodeHint: '',
        headline: `Merry Christmas Anh ${displayName}!`,
        recipient: `Anh ${displayName}`,
        message: `Chúc anh ${displayName} một mùa Giáng Sinh thật vui vẻ, ấm áp và tràn đầy năng lượng tích cực! Cảm ơn anh vì lúc nào cũng quan tâm và đồng hành cùng em. Chúc anh bước sang năm mới công việc hanh thông, mọi dự định đều thành công rực rỡ và luôn thật nhiều niềm vui nhé!`,
        sender: 'Em Phong 😊✨',
        trackId: 'christmas',
      };

    case 'chi':
      return {
        passcode: '1010',
        passcodeHint: '',
        headline: `Giáng Sinh An Lành, Chị ${displayName}!`,
        recipient: `Chị ${displayName}`,
        message: `Noel vui vẻ nha chị ${displayName}! Chúc chị một mùa đông thật ấm áp, luôn xinh đẹp, rạng rỡ và lúc nào cũng gặp thật nhiều điều may mắn. Mong mọi kế hoạch sắp tới của chị đều suôn sẻ, bình an và tràn ngập những khoảnh khắc hạnh phúc nhé!`,
        sender: 'Em Phong 😊💐',
        trackId: 'christmas',
      };

    case 'em':
      return {
        passcode: '1010',
        passcodeHint: '',
        headline: `Giáng Sinh vui vẻ nhé, ${displayName}!`,
        recipient: `Em ${displayName}`,
        message: `Noel vui vẻ nha ${displayName}! Chúc em cùng gia đình một mùa Giáng Sinh thật bình an, ấm áp và tràn ngập tiếng cười. Mong em luôn giữ gìn sức khỏe, lúc nào cũng vui tươi, tự tin và gặt hái thật nhiều thành công với những ước mơ phía trước nhé!`,
        sender: 'Anh Phong 😊🎄',
        trackId: 'christmas',
      };

    case 'banbe':
      return {
        passcode: '1010',
        passcodeHint: '',
        headline: `Merry Christmas ${displayName}!`,
        recipient: displayName,
        message: `Giáng Sinh thật chill nha ${displayName}! Chúc cậu mùa Noel này ăn ngon, ngủ kỹ, lúc nào cũng vui hết nấc và không còn deadline dí nữa. Mong năm mới tới mọi dự định cậu ấp ủ đều thành hiện thực, tụi mình sớm hẹn nhau đi chơi thật đã nhé!`,
        sender: 'Phong nè 😄🎁',
        trackId: 'christmas',
      };

    case 'khac':
      return buildCustomRelationshipCard(name, customRelationship);
  }
}
