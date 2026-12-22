import type { CardDraft, RelationshipId } from '../types/christmas';

export interface RelationshipOption {
  id: RelationshipId;
  label: string;
  emoji: string;
  signature: string;
}

export const RELATIONSHIP_OPTIONS: RelationshipOption[] = [
  { id: 'bo', label: 'Bố', emoji: '🎄', signature: 'Con Phong 🎄💛' },
  { id: 'me', label: 'Mẹ', emoji: '🥰', signature: 'Con Phong 🥰🎄' },
  { id: 'anh', label: 'Anh', emoji: '✨', signature: 'Em Phong 😊✨' },
  { id: 'chi', label: 'Chị', emoji: '💐', signature: 'Em Phong 😊💐' },
  { id: 'em', label: 'Em', emoji: '🌟', signature: 'Anh Phong 😊🎄' },
  { id: 'banbe', label: 'Bạn bè', emoji: '🎁', signature: 'Phong nè 😄🎁' },
  { id: 'nguoiyeu', label: 'Người yêu', emoji: '❤️', signature: 'Anh Phong của em ❤️✨' },
  { id: 'crush', label: 'Crush', emoji: '🙈', signature: 'Phong nè 🙈💛' },
];

export function buildPersonalizedCard(
  rawName: string,
  relationship: RelationshipId,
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
        message:
          `Chúc anh ${displayName} một mùa Giáng Sinh thật vui vẻ, ấm áp và tràn đầy năng lượng tích cực! Cảm ơn anh vì lúc nào cũng quan tâm và đồng hành cùng em. Chúc anh bước sang năm mới công việc hanh thông, mọi dự định đều thành công rực rỡ và luôn thật nhiều niềm vui nhé!`,
        sender: 'Em Phong 😊✨',
        trackId: 'christmas',
      };

    case 'chi':
      return {
        passcode: '1010',
        passcodeHint: '',
        headline: `Giáng Sinh An Lành, Chị ${displayName}!`,
        recipient: `Chị ${displayName}`,
        message:
          `Noel vui vẻ nha chị ${displayName}! Chúc chị một mùa đông thật ấm áp, luôn xinh đẹp, rạng rỡ và lúc nào cũng gặp thật nhiều điều may mắn. Mong mọi kế hoạch sắp tới của chị đều suôn sẻ, bình an và tràn ngập những khoảnh khắc hạnh phúc nhé!`,
        sender: 'Em Phong 😊💐',
        trackId: 'christmas',
      };

    case 'em':
      return {
        passcode: '1010',
        passcodeHint: '',
        headline: `Giáng Sinh vui vẻ nhé, ${displayName}!`,
        recipient: `Em ${displayName}`,
        message:
          `Noel vui vẻ nha ${displayName}! Chúc em cùng gia đình một mùa Giáng Sinh thật bình an, ấm áp và tràn ngập tiếng cười. Mong em luôn giữ gìn sức khỏe, lúc nào cũng vui tươi, tự tin và gặt hái thật nhiều thành công với những ước mơ phía trước nhé!`,
        sender: 'Anh Phong 😊🎄',
        trackId: 'christmas',
      };

    case 'banbe':
      return {
        passcode: '1010',
        passcodeHint: '',
        headline: `Merry Christmas ${displayName}!`,
        recipient: displayName,
        message:
          `Giáng Sinh thật chill nha ${displayName}! Chúc cậu mùa Noel này ăn ngon, ngủ kỹ, lúc nào cũng vui hết nấc và không còn deadline dí nữa. Mong năm mới tới mọi dự định cậu ấp ủ đều thành hiện thực, tụi mình sớm hẹn nhau đi chơi thật đã nhé!`,
        sender: 'Phong nè 😄🎁',
        trackId: 'christmas',
      };

    case 'nguoiyeu':
      return {
        passcode: '1010',
        passcodeHint: '',
        headline: `Gửi ${displayName} thương nhất`,
        recipient: displayName,
        message:
          `Giáng Sinh an lành nhé ${displayName} của anh! Ngoài kia mùa đông có lạnh đến mấy, chỉ cần nghĩ tới nụ cười của em là lòng anh đã thấy ấm áp vô cùng. Cảm ơn em vì đã ở bên và làm năm nay của anh trở nên thật đặc biệt. Chúc em luôn bình an, hạnh phúc và mãi thật vui bên anh nhé!`,
        sender: 'Anh Phong của em ❤️✨',
        trackId: 'christmas',
      };

    case 'crush':
      return {
        passcode: '1010',
        passcodeHint: '',
        headline: `Giáng Sinh thật ngọt ngào nhé, ${displayName}`,
        recipient: displayName,
        message:
          `Noel vui vẻ nha ${displayName}! Chẳng biết nói gì cho thật khéo, chỉ muốn chúc cậu một mùa Giáng Sinh thật bình an, ấm áp và luôn giữ nụ cười rạng rỡ khiến người đối diện xao xuyến như vậy. Mong mọi điều dịu dàng và tốt đẹp nhất sẽ luôn ở bên cậu mỗi ngày nhé!`,
        sender: 'Phong nè 🙈💛',
        trackId: 'christmas',
      };
  }
}
