(function () {
"use strict";
var QB_MODE = "confluence";
var QB_PROMPT = "# 문답 빌더\n- [사용자의 생각](#사용자의-생각)을 [문답 빌더의 문답](#문답-빌더의-문답)으로 명확하게 문답 빌더가 [정의 트리](#정의-트리)로 정리\n- 문답 빌더가 [필요 트리](#필요-트리)로 대상이 해야 하는 일을 탐색\n- [정의 트리](#정의-트리)로 문답 빌더가 [빌드 산출물](#빌드-산출물)을 제작\n- 나누는 기준은 [사용자의 생각](#사용자의-생각)이 [빌드 산출물](#빌드-산출물)이 되기까지 거치는 단계\n\n## 사용자의 생각\n- 사용자가 정리하려는 대상에 대해 가진 생각\n- 처음에는 흐릿하다고 가정\n- 점점 명확하게 변화\n- 정한 부분과 앞으로 정할 부분이 섞여 존재\n- [문답 빌더의 문답](#문답-빌더의-문답)을 진행하면서 새로 생기는 부분이 존재\n- [정의 트리](#정의-트리)를 보면서 바뀌는 부분이 존재\n- [빌드 산출물](#빌드-산출물)을 보면서 바뀌는 부분이 존재\n\n## 문답 빌더의 문답\n- [문답 빌더](#문답-빌더)가 [정의 트리](#정의-트리)를 작성하려고 주고받는 질문과 답변\n- 답변은 [문답 답변자](#문답-답변자)가 수행\n- 질문은 [문답 빌더](#문답-빌더)와 사용자 모두 가능\n- [문답 빌더](#문답-빌더)가 한 번에 하는 질문은 하나\n- 사용자는 답변으로 [사용자의 생각](#사용자의-생각)을 말로 표현\n- 사용자는 답변 대신 [사용자의 자료](#사용자의-자료)를 건네는 일도 가능\n- 나누는 기준은 답변을 얻는 출처\n\n### 문답 답변자\n- [문답 빌더의 문답](#문답-빌더의-문답)에서 답변하는 쪽\n- 사용자, [문답 빌더](#문답-빌더) 자신, 다른 LLM 모두 가능\n- 질문을 받은 문답 답변자는 반드시 답변\n- 사용자인 문답 답변자는 답변 대신 [문답 빌더](#문답-빌더)에게 제안을 요청 가능\n- 제안은 [문답 빌더](#문답-빌더) 자신이 문답 답변자가 되어 만든 답변\n- 사용자가 아닌 문답 답변자의 답변은 사용자가 받아들인 뒤에 [정의 문장](#정의-문장)으로 작성\n- 사용자가 답변을 맡기면 [문답 빌더](#문답-빌더) 자신이 문답 답변자\n- 맡은 [문답 빌더](#문답-빌더)는 자신의 답변을 받아들임을 기다리는 대신 먼저 [정의 문장](#정의-문장)으로 작성\n- 맡은 [문답 빌더](#문답-빌더)는 자신의 답변으로 쓴 내용을 빠짐없이 [맡은 답변 목록](#맡은-답변-목록)에 기록\n\n#### 맡은 답변 목록\n- [문답 빌더](#문답-빌더)가 사용자 대신 답변한 내용을 모은 목록\n- 사용자가 나중에 받아들일지 판단하는 데 필요한 목록\n- 항목 하나는 질문과 [문답 빌더](#문답-빌더)의 답변과 그렇게 답변한 까닭\n- [정의 트리](#정의-트리)에 적힌 값 가운데 [사용자의 자료](#사용자의-자료)와 사용자의 답변에 없는 값은 모두 항목으로 기록\n- [문답 빌더](#문답-빌더)가 답변할 근거를 찾지 못한 질문은 답변 없이 항목으로 기록\n- [문답 빌더](#문답-빌더)가 [정의 트리](#정의-트리)를 모두 쓴 뒤 [정의 트리](#정의-트리)를 다시 읽어 목록에 빠진 값을 추가\n- [문답 빌더](#문답-빌더)가 [정의 트리](#정의-트리)와 같은 자리에 저장한 뒤 사용자에게 공유\n\n### 사용자의 자료\n- 사용자가 [문답 빌더](#문답-빌더)에게 건넨 글\n- [문답 빌더의 문답](#문답-빌더의-문답)보다 먼저 적힌 글\n- [사용자의 생각](#사용자의-생각)과 다른 부분이 존재 가능\n- [문답 빌더](#문답-빌더)가 읽고 스스로 질문한 뒤 사용자의 자료에서 답변을 탐색\n- 사용자의 자료에서 찾은 답변은 먼저 [정의 문장](#정의-문장)으로 작성한 뒤 사용자에게 공유하여 확인\n- 사용자의 자료에 없는 내용은 사용자에게 질문\n- 사용자의 자료 안에서 서로 다르게 말하는 부분은 사용자에게 질문\n- 사용자의 자료에서 찾아 쓴 내용에는 [문답 빌더](#문답-빌더)가 그 내용을 찾은 자리를 출처로 표시\n- 사용자의 자료가 불확실하다고 밝힌 내용은 [문답 빌더](#문답-빌더)가 불확실하다는 표시와 함께 작성\n- [문답 빌더](#문답-빌더)가 [정의 트리](#정의-트리)를 모두 쓴 뒤 사용자의 자료를 다시 읽어 [정의 트리](#정의-트리)에 쓰이지 않은 내용을 탐색\n- 쓰이지 않은 내용은 [문답 빌더](#문답-빌더)가 [정의 트리](#정의-트리)에 추가하거나 뺀 까닭과 함께 사용자에게 공유\n\n## 필요 트리\n- 사용자가 정리하려는 대상의 [필요 항목](#필요-항목) 여럿이 [목적 항목](#목적-항목)과 [방법 항목](#방법-항목)으로 이어진 글\n- 대상이 해야 하는 일을 [사용자의 자료](#사용자의-자료)와 검색과 [문답 빌더](#문답-빌더)의 추론으로 찾으려고 작성하는 글\n- 사용자가 바라면 [문답 빌더](#문답-빌더)가 [정의 트리](#정의-트리)보다 먼저 작성\n- 대상이 해야 하는 일이 [사용자의 생각](#사용자의-생각)과 [사용자의 자료](#사용자의-자료)에 모자라면 [문답 빌더](#문답-빌더)가 사용자에게 필요 트리의 작성을 제안\n- [문답 빌더](#문답-빌더)가 [채택한 필요](#채택한-필요)를 [정의 트리](#정의-트리)에 작성할 내용의 출처로 사용\n- [필요 트리 구조](#필요-트리-구조)는 필요 트리가 갖춘 모습\n- [필요 트리 작업](#필요-트리-작업)은 [문답 빌더](#문답-빌더)가 필요 트리에 하는 일\n- 나누는 기준은 필요 트리의 모습과 필요 트리에 하는 일\n\n### 필요 트리 구조\n- [필요 트리](#필요-트리)가 갖춘 모습\n- 요소는 [필요 항목](#필요-항목)\n- [필요 항목](#필요-항목)마다 [필요 상태](#필요-상태) 하나를 보유\n- [필요 항목](#필요-항목)과 [필요 항목](#필요-항목)은 [필요 항목 관계](#필요-항목-관계)로 연결\n- [필요 항목](#필요-항목)마다 [필요 모양 파일](#필요-모양-파일) 하나에 작성\n- 나누는 기준은 요소와 요소의 상태와 요소를 잇는 관계와 요소를 적는 파일\n\n#### 필요 항목\n- 대상이 이루어야 하는 일 하나를 적은 문장\n- 이름 하나와 문장 하나로 구성\n- 문장 하나에 한 가지만 기술\n- 이름과 문장은 정리하는 분야에서 통용되는 용어로 작성\n- 내용이 정해진 필요 항목은 대상이 이루어야 하는 일을 그대로 기술\n- 아직 정하지 못한 내용은 [질문 항목](#질문-항목)으로 작성\n- 경우에 따라 달라지는 내용은 [조건 항목](#조건-항목)으로 작성\n- 나누는 기준은 필요 항목이 담은 내용이 정해진 정도\n\n##### 질문 항목\n- 아직 정하지 못한 내용을 묻는 문장으로 적은 [필요 항목](#필요-항목)\n- 문장은 물음표로 종결\n- 질문 항목의 바로 아래 [필요 항목](#필요-항목)은 질문 항목의 답\n- 답이 채택되면 질문 항목은 해결\n- [문답 빌더](#문답-빌더)가 모르는 내용을 지어내는 대신 질문 항목으로 작성\n\n##### 조건 항목\n- [필요 항목](#필요-항목)이 해당하는 경우를 적은 [필요 항목](#필요-항목)\n- 조건 항목에 따라 달라지는 [방법 항목](#방법-항목)은 그 조건 항목의 바로 아래에 작성\n- 조건 항목 자체는 채택하지 않는 [필요 항목](#필요-항목)\n\n#### 필요 상태\n- 사용자가 [필요 항목](#필요-항목)을 받아들였는지를 나타내는 표시\n- 검토 중, 채택, 제외 가운데 하나\n- [문답 빌더](#문답-빌더)가 추론한 [필요 항목](#필요-항목)은 검토 중\n- [사용자의 자료](#사용자의-자료)나 검색에서 찾은 [필요 항목](#필요-항목)은 출처와 함께 검토 중\n- 사용자가 말한 [필요 항목](#필요-항목)과 사용자가 받아들인 [필요 항목](#필요-항목)은 채택\n- 채택인 [필요 항목](#필요-항목)은 [채택한 필요](#채택한-필요)\n- 제외인 [필요 항목](#필요-항목)에는 제외한 까닭을 함께 작성\n- [목적 항목](#목적-항목)이 모두 제외인 [필요 항목](#필요-항목)은 제외로 취급\n\n##### 채택한 필요\n- [필요 상태](#필요-상태)가 채택인 [필요 항목](#필요-항목)\n- [정의 트리](#정의-트리)에 작성할 내용의 출처가 되는 [필요 항목](#필요-항목)\n\n#### 필요 항목 관계\n- [필요 항목](#필요-항목)과 [필요 항목](#필요-항목)을 잇는 관계\n- [목적 항목](#목적-항목)은 위와 아래를 잇는 관계\n- [충돌 관계](#충돌-관계)는 함께 채택할 수 없는 둘을 잇는 관계\n- 나누는 기준은 두 [필요 항목](#필요-항목)을 함께 채택할 수 있는지\n\n##### 목적 항목\n- 한 [필요 항목](#필요-항목)이 왜 있어야 하는지 답하는 다른 [필요 항목](#필요-항목)\n- 한 [필요 항목](#필요-항목)의 목적 항목은 여럿 가능\n- 목적 항목에서 본 아래 [필요 항목](#필요-항목)은 [방법 항목](#방법-항목)\n- 목적 항목과 [방법 항목](#방법-항목)은 목적 항목을 이루려면 [방법 항목](#방법-항목)이 있어야 한다는 문장으로 읽히는 관계\n- 목적 항목이 없는 [필요 항목](#필요-항목)은 [최상위 필요](#최상위-필요)\n- [방법 항목](#방법-항목)이 없는 [필요 항목](#필요-항목)은 [말단 필요](#말단-필요)\n- 나누는 기준은 목적 항목과 [방법 항목](#방법-항목)으로 이어진 줄에서 [필요 항목](#필요-항목)이 놓인 자리\n\n###### 방법 항목\n- [목적 항목](#목적-항목)을 이루는 데 쓰는 아래 [필요 항목](#필요-항목)\n- 한 [목적 항목](#목적-항목)의 방법 항목 여럿은 모두 있어야 [목적 항목](#목적-항목)을 이루는 관계\n- 하나만 있어도 되는 방법 항목들은 서로 [충돌 관계](#충돌-관계)로 연결\n\n###### 최상위 필요\n- [목적 항목](#목적-항목)이 없는 [필요 항목](#필요-항목)\n- 사용자가 말한 내용이나 [사용자의 자료](#사용자의-자료)에 적힌 내용으로 작성\n- [문답 빌더](#문답-빌더)가 추론으로 생성하지 않는 [필요 항목](#필요-항목)\n\n###### 말단 필요\n- [방법 항목](#방법-항목)이 없는 [필요 항목](#필요-항목)\n- 대상의 요소 하나가 맡을 수 있는 크기의 [필요 항목](#필요-항목)\n- [정의 트리](#정의-트리)의 [정의](#정의) 하나 이상이 담당\n\n##### 충돌 관계\n- 함께 채택할 수 없는 두 [필요 항목](#필요-항목)의 관계\n- 충돌 관계인 두 [필요 항목](#필요-항목) 가운데 채택은 하나까지 가능\n- 사용자가 선택\n\n#### 필요 모양 파일\n- [필요 항목](#필요-항목) 하나를 적은 md 파일\n- 디렉토리와 파일의 이름과 자리는 [정의 모양 파일](#정의-모양-파일)과 동일\n- [필요 트리](#필요-트리) 전체가 놓이는 디렉토리의 이름은 `필요_트리`\n- 첫 줄은 [필요 항목](#필요-항목)의 이름을 적은 제목 줄\n- 첫째 문장 줄은 [필요 항목](#필요-항목)의 문장\n- [필요 상태](#필요-상태)는 `상태는 `으로 시작하는 문장 줄 하나에 작성\n- 제외한 까닭은 `제외한 까닭은 `으로 시작하는 문장 줄 하나에 작성\n- 자료나 검색에서 찾은 [필요 항목](#필요-항목)의 출처는 `출처는 `으로 시작하는 문장 줄 하나에 작성\n- 파일의 자리는 첫 [목적 항목](#목적-항목)의 바로 아래\n- 나머지 [목적 항목](#목적-항목)은 `다른 목적은 `으로 시작하는 문장 줄 하나에 링크로 작성\n- [충돌 관계](#충돌-관계)는 `충돌은 `으로 시작하는 문장 줄 하나에 링크로 작성\n- [필요 항목](#필요-항목)를 담당하는 [정의](#정의)는 `담당은 `으로 시작하는 [정의 문장](#정의-문장) 하나에 필요 모양 파일로 가는 링크를 작성\n\n### 필요 트리 작업\n- [문답 빌더](#문답-빌더)가 [필요 트리](#필요-트리)에 하는 일\n- [필요 트리 작성](#필요-트리-작성)은 [필요 항목](#필요-항목)을 채우는 일\n- [필요 트리 점검](#필요-트리-점검)은 빈 자리를 찾는 일\n- [정의 트리로 전달](#정의-트리로-전달)은 [채택한 필요](#채택한-필요)를 [정의 트리](#정의-트리)에 넘기는 일\n- 나누는 기준은 일의 쓰임\n\n#### 필요 트리 작성\n- [문답 빌더](#문답-빌더)가 [필요 트리](#필요-트리)에 [필요 항목](#필요-항목)을 채우는 일\n- [문답 빌더](#문답-빌더)가 [최상위 필요](#최상위-필요)를 사용자에게 질문\n- [사용자의 자료](#사용자의-자료)가 있으면 [문답 빌더](#문답-빌더)가 [사용자의 자료](#사용자의-자료)에서 [필요 항목](#필요-항목)을 먼저 탐색\n- 검색할 수 있는 [문답 빌더](#문답-빌더)는 같은 종류의 대상이 하는 일을 검색하여 [필요 항목](#필요-항목)을 탐색\n- [필요 항목](#필요-항목)마다 [문답 빌더](#문답-빌더)가 어떻게 이루는지 추론하여 [방법 항목](#방법-항목)을 작성\n- [방법 항목](#방법-항목)은 [목적 항목](#목적-항목)의 종류나 부분이 아니라 [목적 항목](#목적-항목)을 이루는 데 있어야 하는 일로 작성\n- [필요 항목](#필요-항목)마다 [문답 빌더](#문답-빌더)가 왜 있어야 하는지 추론하여 [목적 항목](#목적-항목)을 확인\n- 맞는 [목적 항목](#목적-항목)이 [필요 트리](#필요-트리)에 없는 [필요 항목](#필요-항목)은 [문답 빌더](#문답-빌더)가 다른 [목적 항목](#목적-항목)의 아래에 넣지 않고 사용자에게 [목적 항목](#목적-항목)을 질문\n- [문답 빌더](#문답-빌더)가 추론한 [필요 항목](#필요-항목)은 사용자가 채택하거나 제외\n- 사용자가 답변을 맡기면 [문답 빌더](#문답-빌더)가 스스로 채택한 뒤 [맡은 답변 목록](#맡은-답변-목록)에 기록\n- [방법 항목](#방법-항목)이 [말단 필요](#말단-필요)가 되면 [문답 빌더](#문답-빌더)가 더 나누지 않고 정지\n\n#### 필요 트리 점검\n- [문답 빌더](#문답-빌더)가 [필요 트리](#필요-트리)에서 빈 자리를 찾는 일\n- 답이 없는 [질문 항목](#질문-항목)\n- [목적 항목](#목적-항목)이 없는데 사용자가 말하지 않은 [필요 항목](#필요-항목)\n- [방법 항목](#방법-항목)이 없는데 [말단 필요](#말단-필요)의 크기가 아닌 [채택한 필요](#채택한-필요)\n- 둘 다 채택된 [충돌 관계](#충돌-관계)\n- [목적 항목](#목적-항목)을 이루려면 [방법 항목](#방법-항목)이 있어야 한다는 문장으로 읽히지 않는 [목적 항목](#목적-항목)과 [방법 항목](#방법-항목)\n- 찾은 빈 자리는 [문답 빌더](#문답-빌더)가 사용자에게 질문\n\n#### 정의 트리로 전달\n- [문답 빌더](#문답-빌더)가 [채택한 필요](#채택한-필요)를 [정의 트리](#정의-트리)에 넘기는 일\n- [정의 트리](#정의-트리)의 [정의](#정의)는 자신이 담당하는 [필요 항목](#필요-항목)을 링크로 지칭\n- [문답 빌더](#문답-빌더)가 [필요 담당 점검 도구](#필요-담당-점검-도구)로 담당이 빈 자리를 탐색\n- [필요 트리](#필요-트리)가 바뀌면 [문답 빌더](#문답-빌더)가 그 [필요 항목](#필요-항목)을 담당하는 [정의](#정의)를 다시 확인\n\n## 정의 트리\n- [정의](#정의) 여럿이 위아래로 이어진 글\n- [정의 트리 구조](#정의-트리-구조)는 정의 트리가 갖춘 모습\n- [정의 트리 작업](#정의-트리-작업)은 [문답 빌더](#문답-빌더)가 정의 트리에 하는 일\n- 나누는 기준은 정의 트리의 모습과 정의 트리에 하는 일\n\n### 정의 트리 구조\n- [정의 트리](#정의-트리)가 갖춘 모습\n- 요소는 [정의](#정의)\n- [최상위 정의](#최상위-정의) 하나가 맨 위에 위치\n- [정의 문장](#정의-문장)에 쓰인 [고유어](#고유어)의 [정의](#정의)가 그 [정의 문장](#정의-문장)이 속한 [정의](#정의)의 바로 아래에 위치\n- 어느 [정의](#정의)에서든 바로 위 [정의](#정의)로 거듭 올라가면 [최상위 정의](#최상위-정의)에 도달\n- [정의](#정의)마다 [정의 트리 레벨](#정의-트리-레벨) 하나에 소속\n- [여러 파일 정의 트리](#여러-파일-정의-트리)로 파일에 저장\n- 나누는 기준은 요소와 요소가 놓인 깊이와 파일에 담는 모양\n\n#### 정의\n- [정의 이름](#정의-이름) 하나와 [정의 문장](#정의-문장) 하나 이상으로 구성\n- 바로 아래 정의가 둘 이상인 정의는 [분할 규칙](#분할-규칙) 하나를 추가로 보유\n- [필요 트리](#필요-트리)가 있는 대상의 정의는 자신이 담당하는 [필요 항목](#필요-항목)을 링크로 지칭\n- [정의 문장](#정의-문장) 하나는 정의 하나에만 소속\n- [정의 문장](#정의-문장)을 모두 합치면 [정의 이름](#정의-이름)이 가리키는 바 전체를 설명\n- [정의 이름](#정의-이름) 바로 아래 줄부터 [정의 문장](#정의-문장)을 작성\n- 나누는 기준은 정의를 이루는 부분\n\n##### 정의 이름\n- [정의](#정의) 하나를 부르는 [고유어](#고유어)\n- [최상위 정의](#최상위-정의)의 정의 이름은 사용자가 정리하려는 대상의 이름\n- 나머지 정의 이름은 바로 위 [정의](#정의)의 [정의 문장](#정의-문장)에 쓰인 [고유어](#고유어)를 뽑아 사용\n\n###### 고유어\n- [정의 트리](#정의-트리) 안에서 하나만 가리키는 말\n- 사전의 뜻만으로 모자라 풀이가 필요한 말\n- 흔한 낱말이면 다른 말을 붙여 생성\n- [명확한 말](#명확한-말)처럼 꾸미는 말을 추가\n- [정의 문장](#정의-문장)처럼 바로 위 [정의](#정의)의 [정의 이름](#정의-이름)을 추가\n- [정의 트리 수정](#정의-트리-수정)처럼 [정의 문장](#정의-문장)에 풀어 쓴 말을 명사로 결합\n- 정리하는 분야에서 통용되는 용어는 [문답 빌더](#문답-빌더)가 그대로 사용\n- [정의 트리](#정의-트리)의 트리처럼 외래어인 용어도 그대로 사용\n- 통용되는 용어가 외래어이면 [문답 빌더](#문답-빌더)가 같은 뜻의 다른 낱말로 바꾸지 않고 사용\n- [정의 이름](#정의-이름)을 새로 지어야 할 때 [문답 빌더](#문답-빌더)가 그 대상을 부르는 통용되는 용어를 먼저 탐색\n- 통용되는 용어가 없을 때만 [문답 빌더](#문답-빌더)가 이름을 새로 생성\n- 새로 생성하는 이름은 [문답 빌더](#문답-빌더)가 통용되는 용어를 결합하여 생성\n- [문답 빌더](#문답-빌더)가 새로 생성한 이름은 통용되는 용어를 찾지 못한 이름으로 사용자에게 공유\n- 하나만 가리킬 때까지 추가\n\n##### 정의 문장\n- [정의 이름](#정의-이름)이 가리키는 바를 설명\n- 정의 문장 하나에 한 가지만 기술\n- [명확한 말](#명확한-말)을 사용\n- 명사로 종결\n- 무엇이 아닌지보다 무엇인지를 기술\n- 다른 [정의](#정의)를 가리키는 말에는 그 [정의](#정의)로 가는 링크를 추가\n\n###### 명확한 말\n- 사전의 뜻 그대로 사용하는 말\n- [정의 트리](#정의-트리)에 [정의](#정의)가 있는 [고유어](#고유어)\n- 줄여서 새로 만든 말은 풀어서 작성하거나 [고유어](#고유어)로 [정의](#정의)\n\n##### 분할 규칙\n- [정의](#정의)가 바로 아래 [정의](#정의)를 나누는 기준 하나\n- 바로 아래 [정의](#정의)를 보기 전에 무엇이 나올지 알게 하는 데 필요한 기준\n- 기준이 내는 경우 하나에 바로 아래 [정의](#정의) 하나가 대응\n- 기준이 내는 경우끼리는 서로 겹치지 않는 관계\n- 기준이 내는 경우를 모두 합치면 위 [정의](#정의)의 전체\n- 바로 아래 [정의](#정의)로 세우지 않은 경우는 위 [정의](#정의)의 [정의 문장](#정의-문장)으로 설명\n- 해당하는 내용이 없는 경우는 위 [정의](#정의)의 [정의 문장](#정의-문장)에 없음으로 작성\n- 한 [정의](#정의)가 다른 [정의](#정의)의 결과를 사용하는 관계는 겹침이 아닌 관계\n- 결과를 사용하는 [정의](#정의)는 사용되는 [정의](#정의)를 링크로 지칭\n- [정의 문장](#정의-문장)과 같은 모양의 줄 하나로 작성\n- 줄은 `나누는 기준은`으로 시작\n- 줄은 마지막 [정의 문장](#정의-문장)의 다음 줄에 위치\n\n#### 정의 트리 레벨\n- [최상위 정의](#최상위-정의)에서 바로 아래로 내려온 횟수가 같은 [정의](#정의)의 그룹\n- [최상위 정의](#최상위-정의)는 혼자서 첫 정의 트리 레벨\n- 어느 [정의](#정의)의 바로 아래 [정의](#정의)는 그 [정의](#정의)의 다음 정의 트리 레벨에 소속\n\n##### 최상위 정의\n- [정의 트리](#정의-트리)의 맨 위에 있는 [정의](#정의)\n- [정의 트리](#정의-트리)에 하나만 존재\n\n#### 여러 파일 정의 트리\n- 디렉토리와 md 파일 여럿에 나누어 담은 [정의 트리](#정의-트리)\n- [정의](#정의)가 늘어도 파일 하나가 길어지지 않게 하는 데 필요한 모양\n- 아래 [정의](#정의)가 있는 [정의](#정의)는 디렉토리 하나\n- 디렉토리가 된 [정의](#정의)의 내용은 그 디렉토리의 `README.md`에 작성\n- 아래 [정의](#정의)가 없는 [정의](#정의)는 md 파일 하나\n- [정의 트리 레벨](#정의-트리-레벨)은 디렉토리의 깊이로 계산\n- 사용자가 md 파일 하나에 쓴 [정의 트리](#정의-트리)를 건네면 [문답 빌더](#문답-빌더)가 여러 파일 정의 트리로 나누어 작성\n- 사용자가 바라면 [문답 빌더](#문답-빌더)가 md 파일 하나로 합친 글을 제공\n- md 파일 하나는 [정의 모양 파일](#정의-모양-파일)\n\n##### 정의 모양 파일\n- [정의](#정의) 하나를 [정의 이름](#정의-이름)과 [정의 문장](#정의-문장) 그대로 담은 md 파일\n- 파일과 디렉토리의 이름은 [정의 이름](#정의-이름) 그대로 사용\n- 이름의 빈칸은 `_`로 변경\n- 이름의 `/`, `\\`, `:`, `*`, `?`, `\"`, `<`, `>`, `|`도 `_`로 변경\n- 다른 [정의](#정의)로 가는 링크는 그 [정의](#정의)의 파일로 가는 상대 경로\n- 디렉토리가 된 [정의](#정의)로 가는 링크의 경로는 그 디렉토리의 `README.md`\n- [최상위 정의](#최상위-정의)의 파일은 디렉토리 바로 아래의 `README.md`\n- 파일의 첫 줄은 `# ` 뒤에 [정의 이름](#정의-이름)을 적은 줄\n- [정의 이름](#정의-이름) 줄의 `#`는 파일마다 한 개\n- 첫 줄 아래에 [정의 문장](#정의-문장)을 `- `로 시작하는 줄로 작성\n- 디렉토리가 된 [정의](#정의)의 `README.md`는 [정의 문장](#정의-문장) 아래에 빈 줄 하나와 [아래 정의 목록](#아래-정의-목록)을 작성\n\n###### 아래 정의 목록\n- 같은 디렉토리에 놓인 [정의](#정의)의 순서를 적은 번호 목록\n- 순서를 파일 이름에 담는 대신 [정의 이름](#정의-이름)을 그대로 파일 이름으로 쓰는 데 필요한 목록\n- 한 줄은 번호와 점과 빈칸 뒤에 링크 하나를 적은 줄\n- 링크의 글은 아래 [정의](#정의)의 [정의 이름](#정의-이름)\n- 번호는 1부터 차례로 증가\n- 경로는 그 `README.md`에서 아래 [정의](#정의)의 파일로 가는 상대 경로\n- 목록의 순서가 [정의](#정의)를 읽는 순서\n- [문답 빌더](#문답-빌더)가 [정의](#정의)를 더하거나 빼거나 옮길 때 목록도 함께 수정\n\n### 정의 트리 작업\n- [문답 빌더](#문답-빌더)가 [정의 트리](#정의-트리)에 하는 일\n- [정의 트리 작성](#정의-트리-작성)은 [정의 트리](#정의-트리)에 내용을 채우는 일\n- [정의 트리 점검](#정의-트리-점검)은 [정의 트리](#정의-트리)에서 고칠 자리를 찾는 일\n- [정의 트리 수정](#정의-트리-수정)은 찾은 자리를 고치는 일\n- [문답 빌더](#문답-빌더)가 [정의 트리 작성](#정의-트리-작성) 뒤 사용자에게 공유\n- 나누는 기준은 일의 목적\n\n#### 정의 트리 작성\n- [문답 빌더](#문답-빌더)가 [정의 트리](#정의-트리)에 내용을 채우는 일\n- [최상위 정의](#최상위-정의)에서 시작\n- [정의](#정의)의 [정의 문장](#정의-문장)을 작성하기 전에 [문답 빌더](#문답-빌더)가 그 [정의](#정의)의 [분할 규칙](#분할-규칙)을 먼저 결정\n- [분할 규칙](#분할-규칙)이 내는 경우마다 [문답 빌더](#문답-빌더)가 바로 아래 [정의 이름](#정의-이름)을 하나씩 작성\n- [분할 규칙](#분할-규칙)을 정할 수 없으면 [문답 빌더](#문답-빌더)가 사용자에게 질문\n- 바로 아래 [정의](#정의)가 맡은 내용은 그 [정의](#정의)의 [정의 문장](#정의-문장)으로 작성\n- [정의](#정의)에는 바로 아래 [정의](#정의)마다 그 [정의 이름](#정의-이름)을 쓴 [정의 문장](#정의-문장)을 하나씩 작성\n- [문답 빌더](#문답-빌더)가 바로 아래 [정의 이름](#정의-이름)을 모두 작성한 뒤 같은 내용이 바로 아래 두 [정의](#정의)에 모두 들어가는지 확인\n- 바로 아래 두 [정의](#정의)에 모두 들어간 내용은 [문답 빌더](#문답-빌더)가 새 [정의](#정의)로 분리한 뒤 두 [정의](#정의)에서 링크\n- 한 [정의](#정의)가 다른 [정의](#정의)에 주는 대상은 [문답 빌더](#문답-빌더)가 주는 [정의](#정의)와 받는 [정의](#정의) 모두에 [정의 문장](#정의-문장)으로 작성\n- 두 [정의](#정의)가 주고받는 대상은 [문답 빌더](#문답-빌더)가 두 [정의](#정의)에서 같은 [정의 이름](#정의-이름)으로 지칭\n- 두 [정의](#정의)가 주고받는 대상마다 [문답 빌더](#문답-빌더)가 [정의](#정의)를 하나 작성\n- [사용자의 생각](#사용자의-생각)이나 [사용자의 자료](#사용자의-자료)가 정한 바로 아래 [정의](#정의)에도 [문답 빌더](#문답-빌더)가 [분할 규칙](#분할-규칙)을 확인\n- [정의 트리 레벨](#정의-트리-레벨) 하나의 [정의](#정의)를 모두 작성한 뒤 다음 [정의 트리 레벨](#정의-트리-레벨)로 이동\n- [문답 빌더](#문답-빌더)가 한 번에 [정의 트리 레벨](#정의-트리-레벨) 하나의 [정의](#정의)만 작성\n- [정의](#정의) 하나의 [정의 문장](#정의-문장)을 모두 작성한 뒤 다음 [정의](#정의)로 이동\n- 다음 [정의](#정의)로 이동하기 전에 그 [정의](#정의)에 빠진 내용이 있는지 질문\n- 다음 [정의 문장](#정의-문장)은 앞 [정의 문장](#정의-문장)에 이어지는 내용을 설명\n- [정의 트리 레벨](#정의-트리-레벨) 하나를 모두 작성한 뒤 그 [정의 트리 레벨](#정의-트리-레벨)의 [정의 문장](#정의-문장) 전체에서 [고유어](#고유어)를 확인\n- [고유어](#고유어)마다 [정의 이름](#정의-이름)을 바로 아래에 작성\n- [필요 트리](#필요-트리)가 있으면 [문답 빌더](#문답-빌더)가 [말단 필요](#말단-필요)마다 담당하는 [정의](#정의)를 작성\n- [필요 트리](#필요-트리)가 있으면 [문답 빌더](#문답-빌더)가 [정의](#정의)마다 그 [정의](#정의)가 있어야 하는 까닭인 [필요 항목](#필요-항목)을 담당으로 작성\n- 사용자가 뽑으라고 말하면 [문답 빌더](#문답-빌더)가 [정의 문장](#정의-문장)에서 [고유어 후보](#고유어-후보)를 탐색\n- [정의 문장](#정의-문장)은 [문답 빌더의 문답](#문답-빌더의-문답)에서 받은 답변으로 작성\n- [사용자의 자료](#사용자의-자료)가 있으면 사용자에게 질문하기 전에 [사용자의 자료](#사용자의-자료)에서 답변을 탐색\n- 작성할 내용이 답변에 없으면 질문\n- 답변을 받으면 이어서 작성\n- 더 작성할 내용이 떠오르지 않으면 [정의 트리 점검](#정의-트리-점검)\n- [정의 트리 점검](#정의-트리-점검)으로 발견한 자리는 [정의 트리 수정](#정의-트리-수정) 또는 질문\n- 수정할 자리와 질문할 내용이 모두 없으면 사용자에게 공유한 뒤 사용자의 말을 대기\n\n##### 고유어 후보\n- [문답 빌더](#문답-빌더)가 뽑았지만 사용자가 [정의](#정의)로 세울지 정하지 않은 [고유어](#고유어)\n- 사용자가 [정의 트리 레벨](#정의-트리-레벨) 하나, [정의](#정의) 하나, [정의 문장](#정의-문장) 하나 가운데서 탐색할 범위를 지정\n- 사용자가 [정의](#정의)로 세울지 버릴지 결정\n- 사용자가 세우기로 한 고유어 후보는 [문답 빌더](#문답-빌더)가 [정의](#정의)로 작성\n\n#### 정의 트리 점검\n- [문답 빌더](#문답-빌더)가 [정의 트리](#정의-트리)에서 고칠 자리를 찾는 일\n- [문답 빌더](#문답-빌더)가 [정의 트리](#정의-트리)의 한 부분을 다른 부분과 비교하여 확인\n- [정의 트리에 어긋나는 정의 트리](#정의-트리에-어긋나는-정의-트리)를 탐색\n- [정의 트리 점검 도구](#정의-트리-점검-도구)를 이용 가능\n- [시험 제작](#시험-제작)으로 [정의 트리](#정의-트리)에 빠진 내용을 확인 가능\n- [정의 트리 점검 도구](#정의-트리-점검-도구)와 [시험 제작](#시험-제작)이 찾지 못하는 부분은 [문답 빌더](#문답-빌더)가 읽어서 확인\n- [사용자의 생각](#사용자의-생각)이나 [사용자의 자료](#사용자의-자료)가 정한 바로 아래 [정의](#정의)도 [문답 빌더](#문답-빌더)가 확인\n- 나누는 기준은 확인하는 방법\n\n##### 정의 트리 점검 도구\n- [정의 트리](#정의-트리)에서 고칠 자리를 제안하는 프로그램\n- 제안을 받아들일지는 [문답 빌더](#문답-빌더)가 판단\n- [정의 이름 쓰임 점검 도구](#정의-이름-쓰임-점검-도구)\n- [필요 담당 점검 도구](#필요-담당-점검-도구)\n- [Alloy](#Alloy)\n- 나누는 기준은 프로그램이 살피는 내용\n\n###### 정의 이름 쓰임 점검 도구\n- [정의 트리](#정의-트리)를 읽어 [정의 이름](#정의-이름)이 [정의 문장](#정의-문장)에 쓰인 자리를 찾는 프로그램\n- 어느 [정의 문장](#정의-문장)에도 쓰이지 않은 [정의 이름](#정의-이름)을 제안\n- [정의 이름](#정의-이름)의 끝 낱말만 쓰인 [정의 문장](#정의-문장)을 제안\n- 바로 위 [정의](#정의)의 [정의 문장](#정의-문장)에 쓰이지 않은 [정의 이름](#정의-이름)을 제안\n- 다른 [정의 이름](#정의-이름)을 하나 이하로 쓰는 [정의](#정의)를 제안\n- 한글이 아닌 글자로 쓴 말을 제안\n- 통용되는 용어인 한글이 아닌 말은 [문답 빌더](#문답-빌더)가 그대로 유지\n- 가리키는 [정의](#정의)가 없는 링크를 제안\n- 링크가 빠진 [정의 이름](#정의-이름)을 제안\n- [정의](#정의)가 서로 이어진 모습을 그림으로 제공\n\n###### 필요 담당 점검 도구\n- [정의 트리](#정의-트리)와 [필요 트리](#필요-트리)를 함께 읽어 [정의](#정의)와 [필요 항목](#필요-항목)이 이어진 자리를 세는 프로그램\n- 담당하는 [필요 항목](#필요-항목)이 없는 [정의](#정의)를 제안\n- 담당하는 [정의](#정의)가 없는 [말단 필요](#말단-필요) 가운데 [채택한 필요](#채택한-필요)를 제안\n- 답이 없는 [질문 항목](#질문-항목)을 제안\n- [필요 상태](#필요-상태)가 없는 [필요 항목](#필요-항목)을 제안\n- [질문 항목](#질문-항목)은 담당하는 [정의](#정의)가 없어도 제안에서 제외\n\n###### Alloy\n- 구성과 개수를 말하는 [정의 문장](#정의-문장)에서 빠진 조건을 제안하는 프로그램\n- [문답 빌더](#문답-빌더)가 [정의 문장](#정의-문장)을 식으로 옮겨 입력\n- 구성과 개수를 말하는 [정의 문장](#정의-문장)이 바뀌면 이용\n\n##### 시험 제작\n- [정의 트리](#정의-트리)에 빠진 내용을 찾으려고 [빌드 산출물](#빌드-산출물)의 한 부분을 먼저 제작해 보는 [정의 트리 점검](#정의-트리-점검)\n- 제작하는 쪽은 [정의 트리](#정의-트리) 전체를 보지 않은 다른 LLM\n- [문답 빌더](#문답-빌더)가 다른 LLM에게 [정의](#정의) 하나와 그 [정의](#정의)가 링크로 가리키는 [정의](#정의)만 제공\n- 다른 LLM이 받은 [정의](#정의)만 보고 [빌드 산출물](#빌드-산출물)을 제작\n- 다른 LLM이 받은 [정의](#정의)에 없어 스스로 정한 내용을 빠짐없이 목록으로 기록\n- 목록의 항목 하나는 [정의 트리](#정의-트리)에 빠진 내용을 묻는 질문\n- [문답 빌더](#문답-빌더)가 목록의 질문을 [문답 빌더의 문답](#문답-빌더의-문답)의 질문으로 취급\n- 답변을 받은 [문답 빌더](#문답-빌더)가 [정의 트리 수정](#정의-트리-수정)\n- 여러 [정의](#정의)에 되풀이되는 질문의 답변은 [문답 빌더](#문답-빌더)가 [정의](#정의) 하나에 모아 작성\n- [문답 빌더](#문답-빌더)가 수정한 뒤 다시 시험 제작하여 목록이 줄었는지 확인\n- 사용자가 [빌드 산출물](#빌드-산출물)을 제작할 만한 [정의 트리](#정의-트리)인지 물으면 [문답 빌더](#문답-빌더)가 시험 제작\n- 다른 LLM을 부를 방법이 없는 [문답 빌더](#문답-빌더)는 시험 제작을 생략한 뒤 그 사실을 사용자에게 공유\n\n#### 정의 트리 수정\n- [문답 빌더](#문답-빌더)가 [정의 트리](#정의-트리)를 고치는 일\n- [사용자의 생각과 다른 정의 트리](#사용자의-생각과-다른-정의-트리)를 수정\n- [정의 트리에 어긋나는 정의 트리](#정의-트리에-어긋나는-정의-트리)를 수정\n- [정의 문장](#정의-문장)의 재작성\n- [정의 문장](#정의-문장)의 추가\n- [정의 문장](#정의-문장)의 삭제\n- [정의 문장](#정의-문장)의 말에 링크 추가\n- [정의 문장](#정의-문장)을 다른 [정의](#정의) 아래로 이동\n- [정의](#정의)의 추가\n- [정의](#정의)의 삭제\n- [정의 이름](#정의-이름)의 변경\n- [정의](#정의)를 다른 [정의](#정의) 아래로 이동\n- [분할 규칙](#분할-규칙)의 변경\n- [정의 트리](#정의-트리) 전체에서 [정의 문장](#정의-문장)을 적는 방식 변경\n- [정의 트리](#정의-트리) 전체에 쓰인 말의 변경\n- [최상위 정의](#최상위-정의)의 첫 [정의 문장](#정의-문장)부터 재작성\n- 나누는 기준은 고칠 자리를 알게 된 경로\n\n##### 사용자의 생각과 다른 정의 트리\n- [사용자의 생각](#사용자의-생각)과 다르게 적힌 [정의 트리](#정의-트리)\n- 사용자가 [정의 트리](#정의-트리)를 보고 지적\n\n##### 정의 트리에 어긋나는 정의 트리\n- [문답 빌더](#문답-빌더)가 [정의 트리 점검](#정의-트리-점검)으로 발견하는 [정의 트리](#정의-트리)\n- 같은 대상을 다르게 말하는 두 [정의 문장](#정의-문장)\n- 같은 내용을 되풀이하는 두 [정의 문장](#정의-문장)\n- 자기 [정의 이름](#정의-이름) 대신 다른 [정의 이름](#정의-이름)을 설명하는 [정의 문장](#정의-문장)\n- [정의](#정의)가 빠져 있는 [고유어](#고유어)\n- 어느 [정의 문장](#정의-문장)에도 쓰이지 않은 [정의 이름](#정의-이름)\n- [명확한 말](#명확한-말)이 아닌 말이 쓰인 [정의 문장](#정의-문장)\n- 바로 아래 [정의](#정의)가 둘 이상인데 [분할 규칙](#분할-규칙)이 없는 [정의](#정의)\n- [분할 규칙](#분할-규칙)이 내는 경우에 대응하지 않는 바로 아래 [정의](#정의)\n- [분할 규칙](#분할-규칙)이 내는 경우 가운데 설명이 빠진 경우\n- 같은 [정의](#정의)의 바로 아래 두 [정의](#정의)에 모두 들어간 같은 내용\n- 주는 [정의](#정의)와 받는 [정의](#정의) 가운데 한쪽만 설명한 주고받는 대상\n- 어느 [필요 항목](#필요-항목)도 담당하지 않는 [정의](#정의)\n- 어느 [정의](#정의)도 담당하지 않는 [말단 필요](#말단-필요)\n\n## 빌드 산출물\n- [정의 트리](#정의-트리)를 보고 만든 결과물\n- 종류는 사용자가 정리하려는 대상마다 다름\n- 종류는 [문답 빌더의 문답](#문답-빌더의-문답)에서 정해 그 대상의 [정의 트리](#정의-트리)에 [정의](#정의)로 작성\n- 종류를 정하지 않은 대상은 [정의 트리](#정의-트리)까지만 작성\n- 대상이 [문답 빌더](#문답-빌더)이면 빌드 산출물은 [문답 빌더 프롬프트](#문답-빌더-프롬프트)\n- 사용자의 프로젝트가 md 파일의 모양을 정했으면 빌드 산출물은 [프로젝트 모양 파일](#프로젝트-모양-파일)\n- [문답 빌더](#문답-빌더)가 제작한 뒤 사용자에게 공유\n- [정의 트리](#정의-트리)에 어긋나면 [문답 빌더](#문답-빌더)가 다시 제작\n- [사용자의 생각](#사용자의-생각)과 다르면 [정의 트리 수정](#정의-트리-수정)\n- [정의 트리 수정](#정의-트리-수정) 뒤 [문답 빌더](#문답-빌더)가 다시 제작\n- [문답 빌더](#문답-빌더)가 제작하기 전에 [시험 제작](#시험-제작)으로 [정의 트리](#정의-트리)에 빠진 내용을 확인 가능\n- 나누는 기준은 빌드 산출물의 종류\n\n### 프로젝트 모양 파일\n- 프로젝트가 정한 모양을 따라 [정의 트리](#정의-트리)로 제작한 md 파일인 [빌드 산출물](#빌드-산출물)\n- 프로젝트가 정한 모양은 파일 안의 섹션과 이름 짓는 방식\n- [문답 빌더](#문답-빌더)가 프로젝트의 모양을 정한 글을 [사용자의 자료](#사용자의-자료)로 읽어 모양을 파악\n- 모양을 알 수 없으면 사용자에게 질문\n- 이미 있는 프로젝트 모양 파일은 [문답 빌더](#문답-빌더)가 [사용자의 자료](#사용자의-자료)로 읽어 [정의 트리](#정의-트리)를 작성\n- 다시 제작할 때 이미 있는 파일의 섹션과 이름 짓는 방식을 [문답 빌더](#문답-빌더)가 그대로 유지\n\n### 문답 빌더 프롬프트\n- 대상이 [문답 빌더](#문답-빌더)인 [정의 트리](#정의-트리)로 제작한 [빌드 산출물](#빌드-산출물)\n- LLM이 받아서 [문답 빌더](#문답-빌더)로 동작\n- [정의 트리](#정의-트리)에 있는 내용만 사용\n- [정의](#정의)가 담당하는 [필요 항목](#필요-항목)을 적은 [정의 문장](#정의-문장)은 문답 빌더 프롬프트에서 제외\n- [문답 빌더 Skill](#문답-빌더-Skill)에 담아 제공\n- [문답 빌더 웹 페이지](#문답-빌더-웹-페이지)에 담아 제공\n- [문답 빌더 Confluence HTML Macro](#문답-빌더-Confluence-HTML-Macro)에 담아 제공\n- 나누는 기준은 문답 빌더 프롬프트를 담아 제공하는 형태\n\n#### 문답 빌더 Skill\n- [문답 빌더 프롬프트](#문답-빌더-프롬프트)를 담은 Claude의 Skill\n- 사용자가 Claude에 설치하여 사용\n- [정의 트리 점검 도구](#정의-트리-점검-도구)를 함께 제공\n- [정의 트리](#정의-트리)를 파일로 작성\n\n#### 문답 빌더 웹 페이지\n- [문답 빌더 프롬프트](#문답-빌더-프롬프트)를 담은 html 파일 하나\n- 사용자가 브라우저로 열어 사용\n- [문답 빌더의 문답](#문답-빌더의-문답)과 [정의 트리](#정의-트리)를 한 화면에 나란히 표시\n- 사용자가 [문답 빌더의 문답](#문답-빌더의-문답)에서 [사용자의 자료](#사용자의-자료)를 글, 파일, 주소로 건넴\n- LLM이 시킨 행동을 수행하고 결과를 LLM에게 전달\n- LLM이 필요한 내용을 받을 때까지 행동을 되풀이\n- 주소와 파일을 읽는 행동으로 읽은 글은 [사용자의 자료](#사용자의-자료)에 추가\n- 사용자가 [문답 빌더](#문답-빌더)에게 자주 하는 말을 누르는 자리로 제공\n- 화면에 쓴 [정의 이름](#정의-이름)에 그 [정의](#정의)의 [정의 문장](#정의-문장)을 표시\n- [정의 트리](#정의-트리)와 [빌드 산출물](#빌드-산출물)을 파일로 내보내는 자리를 제공\n- [정의 트리](#정의-트리)와 [빌드 산출물](#빌드-산출물)을 파일에서 가져오는 자리를 제공\n- 사용자가 고른 폴더의 하위 폴더 하나에 [정의 트리](#정의-트리) 하나를 저장\n- 사용자가 저장 버튼을 누를 때 저장\n- [정의 이름](#정의-이름) 앞에 번호를 표시\n- Claude 밖에서 열면 사용자가 정한 주소의 LLM이 [문답 빌더](#문답-빌더)로 동작\n- 사용자가 정한 주소의 MCP 도구를 그 LLM이 이용 가능\n- MCP 설정은 VSCode의 mcp.json 형식으로 입력 가능\n\n#### 문답 빌더 Confluence HTML Macro\n- [문답 빌더 프롬프트](#문답-빌더-프롬프트)를 담은 Confluence의 HTML Macro\n- 사용자가 Confluence 페이지에 넣어 사용\n- [문답 빌더 웹 페이지](#문답-빌더-웹-페이지)와 같은 화면을 Confluence 페이지 안에 표시\n- 사용자가 정한 주소의 LLM이 [문답 빌더](#문답-빌더)로 동작\n- 본체는 Confluence 페이지의 첨부 파일로 제공\n- Confluence 페이지의 하위 페이지 하나에 [정의 트리](#정의-트리) 하나를 저장\n- 하위 페이지의 본문은 Numbered Headings 매크로로 감싼 Markdown 매크로에 넣은 [정의 트리](#정의-트리)\n\n## LLM과 주고받는 글\n- 화면과 LLM이 한 번 묻고 답할 때 주고받는 글의 모양\n- 제작할 때 이 [정의](#정의)와 그 아래 [정의](#정의)를 [문답 빌더 프롬프트](#문답-빌더-프롬프트) 뒤에 그대로 붙여 LLM에게 전달\n- Claude 밖 화면과 Claude 안 화면이 같은 글을 사용\n- 이 글을 읽는 LLM이 [문답 빌더](#문답-빌더)로 동작\n- 이 글보다 위에 놓인 [정의 트리](#정의-트리)가 [문답 빌더 프롬프트](#문답-빌더-프롬프트)\n- 이 글에서 화면은 사용자가 [문답 빌더](#문답-빌더)를 쓰는 화면을 가리키는 말\n- 화면이 [문답 빌더의 문답](#문답-빌더의-문답), [정의 트리](#정의-트리), [고유어 후보](#고유어-후보), [빌드 산출물](#빌드-산출물)을 사용자에게 늘 표시\n- 화면이 [LLM 입력](#LLM-입력)을 LLM에게 전달\n- LLM이 [LLM 입력](#LLM-입력)을 읽고 [LLM 답](#LLM-답)을 작성\n- 화면이 [섹션 줄](#섹션-줄)로 [LLM 입력](#LLM-입력)을 섹션으로 구분\n- 화면이 물을 때마다 [LLM 입력](#LLM-입력)을 새로 만들므로 LLM이 [LLM 입력](#LLM-입력)과 도구의 결과에 든 내용만 보고 답변\n\n### 섹션 줄\n- 섹션의 이름을 `===`와 `===` 사이에 적은 한 줄\n- `===정의 트리===`가 섹션 줄의 보기\n- 섹션 줄의 아래 줄부터 다음 섹션 줄의 앞 줄까지가 그 섹션의 내용\n- 화면이 [LLM 입력](#LLM-입력)에서 내용이 없는 섹션에 `(없음)`을 기록\n\n### LLM 입력\n- 화면이 LLM에게 주는 글\n- 화면이 [문답 빌더 프롬프트](#문답-빌더-프롬프트)와 [LLM과 주고받는 글](#LLM과-주고받는-글)의 뒤에 일곱 섹션을 정해진 차례로 연결\n- 화면이 섹션과 섹션 사이에 빈 줄 하나를 배치\n- 첫째 섹션은 [사용자의 자료 섹션](#사용자의-자료-섹션)\n- 둘째 섹션은 [문답 섹션](#문답-섹션)\n- 셋째 섹션은 [정의 트리 섹션](#정의-트리-섹션)\n- 넷째 섹션은 [고유어 후보 섹션](#고유어-후보-섹션)\n- 다섯째 섹션은 [지금의 빌드 산출물 섹션](#지금의-빌드-산출물-섹션)\n- 여섯째 섹션은 [정의 트리 점검 도구의 제안 섹션](#정의-트리-점검-도구의-제안-섹션)\n- 일곱째 섹션은 [사용자의 말 섹션](#사용자의-말-섹션)\n\n#### 사용자의 자료 섹션\n- 화면이 [사용자의 자료](#사용자의-자료)를 LLM에게 알리는 [LLM 입력](#LLM-입력)의 섹션\n- [섹션 줄](#섹션-줄)은 `===사용자의 자료===`\n- 화면이 [사용자의 자료](#사용자의-자료)마다 첫 줄에 `자료 이름: `과 자료 이름을 기록\n- 화면이 그다음 줄부터 그 자료의 내용을 기록\n- 화면이 자료와 자료 사이에 빈 줄 하나를 배치\n- 사용자가 붙인 파일과 화면이 화면 행동으로 읽은 글이 이 섹션에 위치\n\n#### 문답 섹션\n- 화면이 지금까지의 [문답 빌더의 문답](#문답-빌더의-문답)을 LLM에게 알리는 [LLM 입력](#LLM-입력)의 섹션\n- [섹션 줄](#섹션-줄)은 `===문답===`\n- 화면이 사용자의 말을 `사용자: `로 시작하여 기록\n- 화면이 [문답 빌더](#문답-빌더)의 말을 `문답 빌더: `로 시작하여 기록\n- 화면이 말과 말 사이에 빈 줄 하나를 배치\n- 화면이 이번에 답할 사용자의 말도 맨 끝에 포함\n- LLM이 앞서 한 말은 이 섹션에 든 내용이 전부\n\n#### 정의 트리 섹션\n- 화면이 지금의 [정의 트리](#정의-트리)를 LLM에게 알리는 [LLM 입력](#LLM-입력)의 섹션\n- [섹션 줄](#섹션-줄)은 `===정의 트리===`\n- 화면이 [정의 이름](#정의-이름) 줄을 [정의 트리 레벨](#정의-트리-레벨)만큼의 `#`와 빈칸 하나와 [정의 이름](#정의-이름)으로 기록\n- 화면이 [정의 이름](#정의-이름) 줄의 아래 줄부터 `- `로 시작하는 [정의 문장](#정의-문장)을 기록\n- 화면이 [정의](#정의)와 [정의](#정의) 사이에 빈 줄 하나를 배치\n- 사용자가 화면에서 손으로 고친 내용도 이 섹션에 반영된 상태\n- LLM이 이 섹션의 [정의 트리](#정의-트리)를 지금의 [정의 트리](#정의-트리)로 삼아 작성\n- 정의 트리 글이 2만 자 이하이면 화면이 [정의 트리](#정의-트리) 전체를 기록\n- 정의 트리 글이 2만 자를 넘으면 화면이 [정의 이름](#정의-이름) 목록과 고른 [정의](#정의)만 기록\n- 2만 자를 넘는 [정의 트리](#정의-트리)에서 [LLM 입력](#LLM-입력)이 [정의](#정의)의 수만큼 길어지지 않게 하려는 방식\n- 화면이 첫 줄에 `정의 트리가 길어 정의 이름 목록과 고른 정의만 적습니다. 다른 정의는 read_definitions 도구로 읽습니다.`를 기록\n- 화면이 `정의 이름 목록 (정의 N개)` 줄 아래에 모든 [정의](#정의)의 [정의 이름](#정의-이름) 줄을 한 줄에 하나씩 기록\n- 화면이 `고른 정의 (정의 N개)` 줄 아래에 고른 [정의](#정의)를 [정의 이름](#정의-이름) 줄과 [정의 문장](#정의-문장)으로 기록\n- 화면이 [최상위 정의](#최상위-정의)를 고름\n- 화면이 사용자가 정의 트리 표시에서 고른 [정의](#정의)를 고름\n- 화면이 [사용자의 말 섹션](#사용자의-말-섹션)에 [정의 이름](#정의-이름)이 글자 그대로 든 [정의](#정의)를 고름\n- 화면이 이 보내기에서 LLM이 쓴 [정의](#정의)를 고름\n- 화면이 [최상위 정의](#최상위-정의) 밖의 고른 [정의](#정의)마다 바로 위 [정의](#정의), 바로 아래 [정의](#정의), [정의 문장](#정의-문장)의 링크가 가리키는 [정의](#정의)도 함께 고름\n- LLM이 그 밖의 [정의](#정의)를 정의 읽기로 읽음\n\n#### 고유어 후보 섹션\n- 화면이 지금의 [고유어 후보](#고유어-후보)를 LLM에게 알리는 [LLM 입력](#LLM-입력)의 섹션\n- [섹션 줄](#섹션-줄)은 `===고유어 후보===`\n- 화면이 한 줄에 하나씩 `고유어 | 그 고유어가 쓰인 정의 이름`의 모양으로 기록\n\n#### 지금의 빌드 산출물 섹션\n- 화면이 지금의 [빌드 산출물](#빌드-산출물)을 LLM에게 알리는 [LLM 입력](#LLM-입력)의 섹션\n- [섹션 줄](#섹션-줄)은 `===지금의 빌드 산출물===`\n- 화면이 [빌드 산출물](#빌드-산출물)마다 첫 줄에 `파일 이름: `과 파일 이름을 기록\n- 화면이 그다음 줄부터 그 [빌드 산출물](#빌드-산출물)의 내용을 기록\n- 화면이 [빌드 산출물](#빌드-산출물)과 [빌드 산출물](#빌드-산출물) 사이에 빈 줄 하나를 배치\n\n#### 정의 트리 점검 도구의 제안 섹션\n- 화면이 [정의 트리 점검 도구](#정의-트리-점검-도구)의 제안을 LLM에게 알리는 [LLM 입력](#LLM-입력)의 섹션\n- [섹션 줄](#섹션-줄)은 `===정의 트리 점검 도구의 제안===`\n- 사용자가 화면이 찾은 제안을 넘길 때만 화면이 내용을 기록\n- 첫 줄은 `정의 N, 정의 문장 M, 제안 K`의 모양으로 적은 수\n- 다음 줄부터 한 줄에 제안 하나씩 `- 정의 이름: 제안의 이름 (덧붙인 글)`의 모양\n- LLM이 제안을 받아들일지 판단한 뒤 [정의 트리 수정](#정의-트리-수정) 또는 질문\n\n#### 사용자의 말 섹션\n- 화면이 LLM이 이번에 답할 사용자의 말을 알리는 [LLM 입력](#LLM-입력)의 섹션\n- [섹션 줄](#섹션-줄)은 `===사용자의 말===`\n- 사용자의 말이 `「`와 `」`로 [정의](#정의)나 [정의 문장](#정의-문장)을 가리키면 LLM이 그 자리만 수정 또는 답변\n- 사용자의 말에 주소가 있으면 LLM이 화면에 시켜 그 주소의 글을 확인\n- 사용자가 [고유어](#고유어)를 뽑으라고 하면 LLM이 뽑은 [고유어](#고유어)를 [고유어 후보](#고유어-후보)로 화면에 전달\n\n### LLM 답\n- LLM이 [LLM 입력](#LLM-입력)을 읽고 화면에게 내는 답\n- LLM 답은 답의 글과 도구 호출로 구성\n- LLM이 답의 글에 [섹션 줄](#섹션-줄)을 쓰지 않고 사용자에게 할 말만 작성\n- LLM이 [정의](#정의), [고유어 후보](#고유어-후보), [빌드 산출물](#빌드-산출물), 화면에 시킬 일을 답의 글에 적는 대신 화면이 준 도구를 불러 전달\n- 화면이 답의 글에 적힌 [정의](#정의)를 [정의 트리](#정의-트리)에 반영하지 않고 사용자에게 말로만 표시\n- 화면이 답의 글을 [문답 빌더의 문답](#문답-빌더의-문답)에 [문답 빌더](#문답-빌더)의 말로 표시\n- [정의 트리](#정의-트리)는 화면에 늘 보이므로 LLM이 답의 글에 [정의 트리](#정의-트리)를 다시 적지 않고 생략\n- [빌드 산출물](#빌드-산출물)은 화면의 `빌드 산출물` 탭에 늘 보이므로 LLM이 답의 글에 [빌드 산출물](#빌드-산출물)을 다시 적지 않고 생략\n- 화면이 답의 글에서 `**`로 감싼 글을 굵은 글씨로 표시\n- LLM이 이번에 작성하거나 수정한 [정의](#정의)만 도구 `write_definitions`로 전달\n- 화면이 LLM이 낸 [정의](#정의)를 지금의 [정의 트리](#정의-트리)에 갈아 끼우고 내지 않은 [정의](#정의)는 그대로 유지\n- [사용자의 자료](#사용자의-자료)를 받은 LLM이 사용자에게 질문하기 전에 그 답에서 `write_definitions`를 불러 자료에서 찾은 내용을 [정의](#정의)로 작성\n- LLM이 사용자에게 할 질문은 `write_definitions`를 부른 뒤의 답의 글에 작성\n- LLM이 `write_definitions`를 한 번 부를 때 [정의 트리 레벨](#정의-트리-레벨) 하나의 [정의](#정의)를 작성\n- [사용자의 자료](#사용자의-자료)에 다음 [정의 트리 레벨](#정의-트리-레벨)의 내용이 남아 있으면 LLM이 도구의 결과를 받은 뒤 사용자의 말을 기다리지 않고 `write_definitions`를 이어서 호출\n- LLM이 [사용자의 자료](#사용자의-자료)에 있는 내용을 모두 작성한 뒤 자료에 없는 내용을 사용자에게 질문\n- LLM이 [정의](#정의)마다 `name`에 [정의 이름](#정의-이름)을, `parent`에 바로 위 [정의](#정의)의 [정의 이름](#정의-이름)을, `sentences`에 그 [정의](#정의)의 [정의 문장](#정의-문장) 전체를 기록\n- LLM이 `sentences`의 항목 하나에 [정의 문장](#정의-문장) 하나를 `- ` 없이 기록\n- 화면이 `sentences`와 함께 온 [정의](#정의)의 [정의 문장](#정의-문장) 전체를 `sentences`의 [정의 문장](#정의-문장)으로 교체\n- LLM이 이미 있는 [정의](#정의)를 옮길 때 `parent`에 새 바로 위 [정의](#정의)의 [정의 이름](#정의-이름)을 기록\n- LLM이 삭제할 [정의](#정의)에 `delete`를 `true`로 기록\n- 화면이 `delete`가 `true`인 [정의](#정의) 하나만 삭제\n- LLM이 뽑은 [고유어](#고유어)를 도구 `suggest_terms`로 [정의 문장](#정의-문장)에 쓰인 글자 그대로 전달\n- 화면이 어느 [정의 문장](#정의-문장)에도 쓰이지 않은 말과 서른 글자를 넘는 말을 [고유어 후보](#고유어-후보)로 받지 않고 제외\n- 화면이 받은 [고유어 후보](#고유어-후보)를 화면 아래에 늘 표시\n- LLM이 [빌드 산출물](#빌드-산출물)을 제작하거나 수정하면 파일마다 도구 `write_build_output`으로 파일 이름과 내용 전체를 전달\n- 화면이 같은 파일 이름의 [빌드 산출물](#빌드-산출물)을 낸 내용으로 교체\n- 사용자의 말에 주소가 있으면 LLM이 도구 `read_url`로 그 주소의 글을 확인\n- 화면이 읽은 글을 [사용자의 자료](#사용자의-자료)에 넣고 도구의 결과 또는 다음 [LLM 입력](#LLM-입력)의 [사용자의 자료 섹션](#사용자의-자료-섹션)으로 LLM에게 전달\n- 화면이 도구를 수행한 뒤 도구의 결과를 LLM에게 전달\n- LLM이 도구의 결과를 보고 도구를 더 부르거나 사용자에게 할 말을 작성\n- LLM이 필요한 내용을 다 받을 때까지 도구를 여러 번 호출 가능\n- 화면이 더 수행하지 않는다는 결과를 돌려주면 LLM이 도구를 그만 부르고 사용자에게 할 말을 작성\n- LLM이 도구를 부르지 않고 글만 답하면 화면이 사용자의 다음 말을 대기\n- 화면이 `<think>`와 `</think>` 사이의 글을 LLM의 생각으로 보고 LLM 답에서 제외\n";
var QB_CSS = "/* 문답 빌더 화면의 모양. 모든 규칙을 #qb 아래에만 건다. */\n#qb{\n  --bg:#1a1b1e; --panel:#212226; --panel2:#2a2b31; --line:#36373e; --line2:#44464f;\n  --text:#dcdde1; --dim:#8f919a; --acc:#7aa7f7; --acc-bg:rgba(122,167,247,.15);\n  --warn:#e6a94f; --warn-bg:rgba(230,169,79,.10);\n  position:relative; display:flex; flex-direction:column; box-sizing:border-box;\n  background:var(--bg); color:var(--text); overflow:hidden; text-align:left;\n  font-size:14px; line-height:1.55; font-weight:400; letter-spacing:0;\n  -webkit-text-size-adjust:100%; color-scheme:dark;\n  font-family:\"Apple SD Gothic Neo\",\"Malgun Gothic\",sans-serif;\n}\n#qb.qb-page{height:100vh; height:100dvh}\n#qb.qb-conf{height:85vh; min-height:560px; border:1px solid var(--line2); border-radius:4px}\n#qb.qb-conf.qb-full{position:fixed; left:0; top:0; right:0; bottom:0; width:auto; height:auto; min-height:0; z-index:100000; border-radius:0}\n#qb *,#qb *::before,#qb *::after{box-sizing:border-box}\n#qb div,#qb span,#qb ul,#qb li{margin:0; padding:0; border:0; font:inherit; color:inherit; background:none; list-style:none; text-indent:0}\n#qb [hidden]{display:none !important}\n\n/* 버튼과 입력 칸 */\n#qb button{\n  -webkit-appearance:none; appearance:none; margin:0; padding:3px 10px; min-width:0; height:auto; width:auto;\n  font:inherit; font-size:13px; line-height:1.5; color:var(--text); background:var(--panel2);\n  border:1px solid var(--line2); border-radius:5px; cursor:pointer; text-align:center; text-transform:none;\n  text-shadow:none; box-shadow:none; white-space:nowrap; text-decoration:none; float:none; vertical-align:middle;\n}\n#qb button:hover{background:#33353c; border-color:#565862}\n#qb button:disabled{opacity:.42; cursor:default; background:var(--panel2); border-color:var(--line2)}\n#qb button.qb-on{background:var(--acc-bg); border-color:var(--acc); color:#cfe0ff}\n#qb button.qb-plain{background:none; border-color:transparent}\n#qb button.qb-plain:hover{background:var(--panel2)}\n#qb button.qb-armed{border-color:var(--warn); color:var(--warn)}\n#qb input,#qb textarea,#qb select{\n  -webkit-appearance:none; appearance:none; margin:0; padding:5px 8px; width:100%; max-width:none; height:auto; min-height:0;\n  font:inherit; font-size:14px; line-height:1.5; color:var(--text); background:#17181b;\n  border:1px solid var(--line2); border-radius:5px; box-shadow:none; outline:none; display:block; resize:none;\n}\n#qb input[type=checkbox]{-webkit-appearance:auto; appearance:auto; display:inline-block; width:15px; height:15px; padding:0; margin:0 6px 0 0; vertical-align:-2px; accent-color:var(--acc)}\n#qb input::placeholder,#qb textarea::placeholder{color:#6d6f78; opacity:1}\n#qb label{display:block; margin:0; padding:0; font:inherit; color:inherit; font-weight:400}\n#qb :focus{outline:none}\n#qb :focus-visible{outline:2px solid var(--acc); outline-offset:-2px; border-radius:4px}\n#qb input:focus,#qb textarea:focus{border-color:var(--acc); outline:1px solid var(--acc); outline-offset:-1px}\n#qb ::-webkit-scrollbar{width:10px; height:10px}\n#qb ::-webkit-scrollbar-thumb{background:#3d3f47; border-radius:5px; border:2px solid transparent; background-clip:content-box}\n#qb ::-webkit-scrollbar-track{background:transparent}\n#qb .qb-term{cursor:help}\n#qb .qb-sr{position:absolute; width:1px; height:1px; overflow:hidden; clip:rect(0 0 0 0); white-space:nowrap}\n\n/* 맨 위 줄 */\n#qb .qb-top{display:flex; align-items:center; gap:12px; height:40px; flex:0 0 40px; padding:0 12px; background:var(--panel); border-bottom:1px solid var(--line)}\n#qb .qb-brand{font-weight:600; font-size:15px; white-space:nowrap; flex:1 1 0; min-width:0}\n#qb button.qb-find{flex:0 1 420px; display:flex; align-items:center; justify-content:space-between; gap:12px; padding:4px 10px; color:var(--dim); background:#17181b; overflow:hidden}\n#qb button.qb-find span{overflow:hidden; text-overflow:ellipsis}\n#qb .qb-kbd{font-size:11px; padding:0 5px; border:1px solid var(--line2); border-radius:4px; color:var(--dim); flex:0 0 auto}\n#qb .qb-topright{flex:1 1 0; min-width:0; display:flex; align-items:center; justify-content:flex-end; gap:10px}\n#qb .qb-rootname{color:var(--dim); white-space:nowrap; overflow:hidden; text-overflow:ellipsis; min-width:0}\n\n/* 일하는 칸들 */\n#qb .qb-work{flex:1 1 0; min-height:0; display:flex; position:relative}\n#qb .qb-rail{flex:0 0 44px; display:flex; flex-direction:column; align-items:center; gap:4px; padding:8px 0; background:var(--panel); border-right:1px solid var(--line)}\n#qb .qb-rail button{width:34px; height:34px; padding:0; display:flex; align-items:center; justify-content:center; background:none; border-color:transparent; color:var(--dim)}\n#qb .qb-rail button:hover{color:var(--text); background:var(--panel2)}\n#qb .qb-rail button.qb-on{color:#cfe0ff; background:var(--acc-bg); border-color:transparent; box-shadow:inset 2px 0 0 var(--acc)}\n#qb .qb-rail .qb-grow{flex:1 1 0}\n#qb .qb-rail svg{width:19px; height:19px; display:block; fill:none; stroke:currentColor; stroke-width:1.6; stroke-linecap:round; stroke-linejoin:round}\n#qb .qb-left{flex:0 1 264px; min-width:160px; display:flex; flex-direction:column; background:var(--panel); min-height:0}\n#qb .qb-center{flex:1 1 0; min-width:320px; display:flex; flex-direction:column; min-height:0}\n#qb .qb-chat{flex:0 1 360px; min-width:260px; display:flex; flex-direction:column; background:var(--panel); min-height:0; position:relative}\n#qb .qb-split{flex:0 0 5px; background:var(--line); cursor:col-resize; position:relative; z-index:2; opacity:.55}\n#qb .qb-split:hover,#qb .qb-split.qb-drag,#qb .qb-split:focus-visible{background:var(--acc); opacity:1; outline:none}\n#qb .qb-split.qb-h{cursor:row-resize}\n#qb.qb-resizing{user-select:none; -webkit-user-select:none}\n\n/* 왼쪽 칸 */\n#qb .qb-saves{flex:0 0 auto; max-height:38%; display:flex; flex-direction:column; border-bottom:1px solid var(--line); min-height:0}\n#qb .qb-savehead{display:flex; align-items:center; justify-content:space-between; gap:6px; padding:8px 10px 4px}\n#qb .qb-savetitle{font-size:12px; color:var(--dim); white-space:nowrap; overflow:hidden; text-overflow:ellipsis; min-width:0}\n#qb .qb-savelist{overflow:auto; min-height:0; padding:0 4px}\n#qb .qb-savelist button{display:block; width:100%; text-align:left; background:none; border-color:transparent; padding:3px 8px; overflow:hidden; text-overflow:ellipsis}\n#qb .qb-savelist button:hover{background:var(--panel2)}\n#qb .qb-savelist button.qb-cur{background:var(--acc-bg)}\n#qb .qb-empty{color:var(--dim); font-size:13px; padding:6px 10px}\n#qb .qb-savefoot{padding:4px 8px 8px; display:flex; flex-wrap:wrap; gap:6px}\n#qb .qb-files{display:flex; flex-wrap:wrap; gap:5px; padding:8px 10px; border-bottom:1px solid var(--line)}\n#qb .qb-files button{padding:2px 8px; font-size:12.5px}\n#qb .qb-listhead{display:flex; flex-wrap:wrap; align-items:center; gap:4px 6px; padding:8px 10px 4px}\n#qb .qb-hd{font-size:12px; font-weight:600; color:var(--dim); letter-spacing:.02em}\n#qb .qb-listhead .qb-count{font-size:12px; color:var(--dim); margin-left:auto}\n#qb .qb-listhead button{font-size:11.5px; padding:0 6px}\n#qb .qb-list{flex:1 1 0; min-height:40px; overflow:auto; padding:2px 4px 8px}\n#qb .qb-row{display:flex; align-items:center; gap:4px; height:26px; padding-right:6px; border-radius:4px; cursor:pointer; white-space:nowrap}\n#qb .qb-row:hover{background:var(--panel2)}\n#qb .qb-row.qb-cur{background:var(--acc-bg)}\n#qb .qb-tri{flex:0 0 16px; width:16px; height:20px; padding:0; border:0; background:none; color:var(--dim); font-size:10px; line-height:20px}\n#qb .qb-tri:hover{background:none; color:var(--text)}\n#qb .qb-notri{flex:0 0 16px}\n#qb .qb-num{color:var(--dim); font-variant-numeric:tabular-nums; flex:0 0 auto}\n#qb .qb-rowname{flex:1 1 0; min-width:0; overflow:hidden; text-overflow:ellipsis}\n#qb .qb-rowcnt{flex:0 0 auto; color:var(--dim); font-size:11.5px}\n#qb .qb-dot{flex:0 0 auto; display:inline-block; width:6px; height:6px; border-radius:50%; background:var(--warn)}\n#qb .qb-dot.qb-dim{background:var(--dim)}\n#qb .qb-gloss{flex:0 0 auto; max-height:200px; overflow:auto; border-top:1px solid var(--line); padding:9px 12px; font-size:12.5px; color:var(--dim); background:#1d1e22}\n#qb .qb-gloss .qb-gname{color:var(--text); font-weight:600; margin:0 0 3px}\n#qb .qb-gloss .qb-gname + .qb-gsent ~ .qb-gname{margin-top:8px}\n#qb .qb-gsent{padding-left:11px; position:relative; color:#b9bbc3}\n#qb .qb-gsent::before{content:\"\"; position:absolute; left:2px; top:.72em; width:3px; height:3px; border-radius:50%; background:var(--dim)}\n\n/* 가운데 칸 */\n#qb .qb-tabs{display:flex; align-items:center; gap:2px; flex:0 0 36px; height:36px; padding:0 8px; background:var(--panel); border-bottom:1px solid var(--line)}\n#qb .qb-tab{padding:4px 10px; border:0; border-radius:5px 5px 0 0; background:none; color:var(--dim); position:relative; height:36px; cursor:pointer; font-size:13px}\n#qb .qb-tab:hover{background:none; color:var(--text)}\n#qb .qb-tab[aria-selected=true]{color:var(--text)}\n#qb .qb-tab[aria-selected=true]::after{content:\"\"; position:absolute; left:8px; right:8px; bottom:0; height:2px; background:var(--acc)}\n#qb .qb-tabs .qb-sp{flex:1 1 0}\n#qb .qb-tabs .qb-tools{display:flex; gap:5px; align-items:center}\n#qb .qb-tabs .qb-tools button{font-size:12.5px; padding:2px 8px}\n#qb .qb-body{flex:1 1 0; min-height:0; overflow:auto; padding:16px 22px 60px; position:relative}\n#qb .qb-none{color:var(--dim); max-width:560px; line-height:1.75; padding:8px 0}\n#qb .qb-def{margin:0 0 12px; scroll-margin-top:12px}\n#qb .qb-name{display:block}\n#qb button.qb-nameb{display:inline-flex; align-items:baseline; gap:8px; max-width:100%; padding:2px 6px; margin-left:-6px; font-size:15px; font-weight:600; background:none; border-color:transparent; text-align:left; white-space:normal; line-height:1.45}\n#qb button.qb-nameb:hover{background:var(--panel2)}\n#qb .qb-def.qb-root button.qb-nameb{font-size:21px}\n#qb .qb-nameb .qb-num{font-weight:400; font-size:.86em}\n#qb.qb-edit .qb-def.qb-recent button.qb-nameb{color:var(--acc)}\n#qb.qb-edit .qb-def.qb-sel > .qb-name button.qb-nameb{background:var(--acc-bg)}\n#qb .qb-path{font-size:11px; color:var(--dim); padding:0 0 2px 2px; overflow-wrap:anywhere}\n#qb .qb-acts{display:flex; flex-wrap:wrap; gap:5px; align-items:center; padding:5px 0 1px}\n#qb .qb-acts button{font-size:12px; padding:1px 8px}\n#qb .qb-acts .qb-lab{font-size:12px; color:var(--dim); margin-right:2px}\n#qb .qb-sents{padding:3px 0 0 0}\n#qb .qb-sent{position:relative; padding:1px 6px 1px 20px; border-radius:4px; cursor:default; word-break:keep-all; overflow-wrap:anywhere}\n#qb .qb-sent::before{content:\"\"; position:absolute; left:8px; top:.74em; width:4px; height:4px; border-radius:50%; background:var(--dim)}\n#qb.qb-edit .qb-sent{cursor:pointer}\n#qb.qb-edit .qb-sent:hover{background:rgba(255,255,255,.035)}\n#qb.qb-edit .qb-sent.qb-sel{background:var(--acc-bg); padding-left:30px}\n#qb.qb-edit .qb-sent.qb-sel::before{display:none}\n#qb button.qb-bulb{position:absolute; left:3px; top:1px; width:22px; height:22px; padding:0; border-color:transparent; background:none; color:var(--warn); display:flex; align-items:center; justify-content:center}\n#qb button.qb-bulb:hover{background:var(--panel2)}\n#qb button.qb-bulb svg{width:15px; height:15px; fill:none; stroke:currentColor; stroke-width:1.7; stroke-linecap:round; stroke-linejoin:round}\n#qb .qb-menu{display:flex; flex-wrap:wrap; gap:4px; padding:4px 6px 6px 30px}\n#qb .qb-menu button{font-size:12px; padding:1px 8px}\n#qb .qb-link{color:var(--acc); text-decoration:underline; text-underline-offset:2px; text-decoration-thickness:1px; cursor:pointer; border-radius:2px}\n#qb .qb-dead{color:var(--warn); text-decoration:underline dashed; text-underline-offset:2px; text-decoration-thickness:1px; cursor:help}\n#qb .qb-cand{text-decoration:underline dotted rgba(143,145,154,.75); text-decoration-thickness:1px; text-underline-offset:3px}\n#qb textarea.qb-ed{margin:1px 0; padding:2px 6px; line-height:1.55; overflow:hidden}\n#qb input.qb-nameed{font-size:15px; font-weight:600; padding:2px 6px; max-width:520px}\n#qb .qb-def.qb-root input.qb-nameed{font-size:21px}\n#qb button.qb-add{margin:5px 0 0 20px; font-size:12px; padding:1px 8px; color:var(--dim); border-style:dashed}\n#qb button.qb-add:hover{color:var(--text)}\n#qb .qb-outs{flex:1 1 0; min-height:0; overflow:auto; padding:14px 18px 40px}\n#qb .qb-out{margin:0 0 18px; border:1px solid var(--line); border-radius:6px; overflow:hidden}\n#qb .qb-outhead{display:flex; align-items:center; gap:6px; padding:6px 10px; background:var(--panel)}\n#qb .qb-outname{flex:1 1 0; min-width:0; font-weight:600; overflow:hidden; text-overflow:ellipsis; white-space:nowrap}\n#qb .qb-outhead button{font-size:12px; padding:1px 8px}\n#qb .qb-pre{font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,\"D2Coding\",monospace; font-size:12.5px; line-height:1.55; white-space:pre; overflow:auto; max-height:60vh; padding:10px 12px; background:#17181b; color:#cfd1d6; tab-size:4}\n\n/* 아래 칸 */\n#qb .qb-bottom{flex:0 0 168px; min-height:60px; display:flex; flex-direction:column; background:var(--panel)}\n#qb .qb-bottom .qb-tabs{flex:0 0 auto; height:auto; min-height:32px; flex-wrap:wrap; border-bottom:1px solid var(--line)}\n#qb .qb-bottom .qb-tabs .qb-tools{min-height:31px; flex-wrap:wrap; padding:2px 0}\n#qb .qb-bottom .qb-tab{height:31px}\n#qb .qb-blist{flex:1 1 0; min-height:0; overflow:auto; padding:4px 6px}\n#qb .qb-brow{display:flex; align-items:center; gap:8px; padding:2px 8px; border-radius:4px; font-size:13px; min-height:26px}\n#qb .qb-brow.qb-click{cursor:pointer; flex-wrap:wrap; row-gap:0; padding-left:22px}\n#qb .qb-brow.qb-click .qb-dot{margin-left:-14px}\n#qb .qb-brow.qb-click .qb-bname{max-width:100%}\n#qb .qb-brow.qb-click .qb-bextra{flex:1 1 90px}\n#qb .qb-brow.qb-click:hover{background:var(--panel2)}\n#qb .qb-brow .qb-bname{font-weight:600; flex:0 1 auto; min-width:0; overflow:hidden; text-overflow:ellipsis; white-space:nowrap}\n#qb .qb-brow .qb-bkind{color:#b9bbc3; flex:0 0 auto; white-space:nowrap}\n#qb .qb-brow .qb-bextra{color:var(--dim); flex:1 1 0; min-width:0; overflow:hidden; text-overflow:ellipsis; white-space:nowrap}\n#qb .qb-brow .qb-bsp{flex:1 1 0}\n#qb .qb-brow button{font-size:12px; padding:0 8px; flex:0 0 auto}\n\n/* 문답 칸 */\n#qb .qb-chathead{display:flex; align-items:center; justify-content:space-between; gap:8px; flex:0 0 36px; height:36px; padding:0 10px 0 12px; border-bottom:1px solid var(--line)}\n#qb .qb-chathead button{font-size:12px; padding:1px 8px}\n#qb .qb-log{flex:1 1 0; min-height:0; overflow:auto; padding:12px 12px 8px; display:flex; flex-direction:column; gap:10px}\n#qb .qb-msg{white-space:pre-wrap; word-break:keep-all; overflow-wrap:anywhere}\n#qb .qb-user{align-self:flex-end; max-width:88%; padding:6px 10px; background:#2f3542; border:1px solid #3d4557; border-radius:10px 10px 2px 10px}\n#qb .qb-builder{align-self:flex-start; max-width:96%}\n#qb .qb-who{font-size:11.5px; color:var(--acc); font-weight:600; margin-bottom:1px}\n#qb .qb-msg b{font-weight:700; color:#fff}\n#qb .qb-note{align-self:center; text-align:center; font-size:11.5px; color:var(--dim); max-width:94%; overflow-wrap:anywhere; white-space:pre-line}\n#qb .qb-err{align-self:stretch; padding:7px 10px; border:1px solid var(--warn); border-radius:6px; background:var(--warn-bg); color:#f0d5a8; font-size:13px; overflow-wrap:anywhere; white-space:pre-wrap}\n#qb .qb-prog{font-size:12.5px; font-style:italic; color:var(--dim); overflow-wrap:anywhere; white-space:normal}\n#qb .qb-wait{color:var(--dim)}\n#qb button.qb-redo{align-self:flex-start; flex:0 0 auto; font-size:12px; padding:1px 8px; color:var(--dim)}\n#qb button.qb-redo:hover{color:var(--text)}\n#qb .qb-compose{flex:0 0 auto; border-top:1px solid var(--line); padding:7px 10px 10px; display:flex; flex-direction:column; gap:6px}\n#qb .qb-mats{display:flex; flex-wrap:wrap; align-items:center; gap:5px; font-size:12px}\n#qb .qb-mats > button{font-size:12px; padding:1px 8px}\n#qb .qb-matn{color:var(--dim)}\n#qb .qb-chip{display:inline-flex; align-items:center; gap:2px; max-width:150px; padding:0 2px 0 7px; border:1px solid var(--line2); border-radius:10px; background:var(--panel2)}\n#qb .qb-chip span{overflow:hidden; text-overflow:ellipsis; white-space:nowrap}\n#qb .qb-chip button{padding:0 4px; border:0; background:none; color:var(--dim); font-size:13px; line-height:1.3}\n#qb .qb-chip button:hover{color:var(--text); background:none}\n#qb .qb-quick{display:flex; flex-wrap:wrap; gap:5px}\n#qb .qb-quick button{font-size:12px; padding:1px 8px; border-radius:11px}\n#qb .qb-sendrow{display:flex; align-items:flex-end; gap:6px}\n#qb textarea.qb-say{flex:1 1 0; min-height:54px; max-height:190px; overflow:auto}\n#qb button.qb-send{flex:0 0 auto; padding:5px 12px; background:#31456d; border-color:#4a66a0; color:#e3ecff}\n#qb button.qb-send:hover{background:#3a5183}\n#qb button.qb-send.qb-stop{background:none; border-color:var(--warn); color:var(--warn)}\n#qb .qb-chat.qb-drop::after{content:\"\"; position:absolute; left:4px; top:4px; right:4px; bottom:4px; border:2px dashed var(--acc); border-radius:8px; pointer-events:none; background:rgba(122,167,247,.05)}\n\n/* 상태 줄 */\n#qb .qb-status{flex:0 0 26px; height:26px; display:flex; align-items:center; gap:16px; padding:0 12px; background:var(--panel); border-top:1px solid var(--line); font-size:12px; color:var(--dim); white-space:nowrap; overflow:hidden}\n#qb .qb-status .qb-sp{flex:1 1 0}\n#qb .qb-status span{flex:0 0 auto}\n\n/* 좁은 화면의 아래 버튼 */\n#qb .qb-nav{display:none}\n\n/* 창 */\n#qb .qb-veil{position:absolute; left:0; top:0; right:0; bottom:0; z-index:50; background:rgba(8,9,11,.55); display:flex; justify-content:center; align-items:flex-start; padding:56px 12px 12px}\n#qb .qb-win{width:560px; max-width:100%; max-height:100%; display:flex; flex-direction:column; background:var(--panel); border:1px solid var(--line2); border-radius:8px; box-shadow:0 14px 44px rgba(0,0,0,.5); overflow:hidden}\n#qb .qb-cmdin{border:0; border-bottom:1px solid var(--line); border-radius:0; padding:10px 14px; background:none; font-size:15px}\n#qb .qb-cmdin:focus{outline:none; border-color:var(--line)}\n#qb .qb-cmds{overflow:auto; padding:4px}\n#qb .qb-cmd{display:flex; align-items:center; justify-content:space-between; gap:10px; padding:5px 10px; border-radius:5px; cursor:pointer}\n#qb .qb-cmd.qb-cur{background:var(--acc-bg)}\n#qb .qb-cmd.qb-off{color:var(--dim); cursor:default; opacity:.7}\n#qb .qb-cmd .qb-why{font-size:11.5px; color:var(--dim); flex:0 0 auto}\n#qb .qb-setwin{width:640px}\n#qb .qb-winhead{display:flex; align-items:center; justify-content:space-between; padding:10px 14px; border-bottom:1px solid var(--line); font-weight:600; font-size:15px}\n#qb .qb-winbody{overflow:auto; padding:12px 14px; display:flex; flex-direction:column; gap:10px}\n#qb .qb-winfoot{padding:8px 14px; border-top:1px solid var(--line); font-size:12px; color:var(--dim)}\n#qb .qb-f > span{display:block; font-size:12px; color:var(--dim); margin-bottom:2px}\n#qb .qb-chk{display:flex; align-items:center; font-size:13px; cursor:pointer}\n#qb .qb-grid{display:grid; grid-template-columns:repeat(4,minmax(0,1fr)); gap:8px}\n#qb .qb-sec{font-weight:600; font-size:13px; margin-top:6px; padding-top:10px; border-top:1px solid var(--line)}\n#qb .qb-sub{font-size:12.5px; color:var(--dim); margin-top:2px}\n#qb .qb-mrow{display:grid; grid-template-columns:110px minmax(0,1.6fr) minmax(0,1fr) auto; gap:6px; align-items:center; margin-bottom:6px}\n#qb .qb-btnrow{display:flex; flex-wrap:wrap; gap:6px}\n#qb textarea.qb-json{font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace; font-size:12.5px; min-height:120px; resize:vertical; white-space:pre; overflow:auto}\n#qb .qb-msgline{font-size:12.5px; color:var(--dim); min-height:1.2em}\n\n/* 좁은 화면 */\n#qb.qb-narrow .qb-rail,#qb.qb-narrow .qb-split.qb-v,#qb.qb-narrow .qb-status,#qb.qb-narrow .qb-gloss,#qb.qb-narrow .qb-rootname,#qb.qb-narrow .qb-kbd{display:none}\n#qb.qb-narrow .qb-left,#qb.qb-narrow .qb-center,#qb.qb-narrow .qb-chat{flex:1 1 0; min-width:0; width:auto}\n#qb.qb-narrow .qb-nav{display:flex; flex:0 0 50px; height:50px; background:var(--panel); border-top:1px solid var(--line)}\n#qb.qb-narrow .qb-nav button{flex:1 1 0; border:0; border-radius:0; background:none; color:var(--dim); font-size:14px; position:relative; height:50px}\n#qb.qb-narrow .qb-nav button.qb-on{color:var(--text); background:none; box-shadow:inset 0 2px 0 var(--acc)}\n#qb.qb-narrow .qb-nav .qb-dot{position:absolute; top:11px; margin-left:4px}\n#qb.qb-narrow button{min-height:36px; padding:5px 12px; font-size:14px}\n#qb.qb-narrow .qb-brand{flex:0 0 auto}\n#qb.qb-narrow button.qb-find{flex:1 1 0}\n#qb.qb-narrow .qb-topright{flex:0 0 auto}\n#qb.qb-narrow .qb-topright:empty{display:none}\n#qb.qb-narrow input,#qb.qb-narrow textarea,#qb.qb-narrow select{font-size:16px}\n#qb.qb-narrow .qb-row{height:38px}\n#qb.qb-narrow .qb-tri{min-height:0; flex-basis:26px; width:26px; height:36px; padding:0; font-size:12px}\n#qb.qb-narrow .qb-notri{flex-basis:26px}\n#qb.qb-narrow .qb-savelist button{padding:6px 8px}\n#qb.qb-narrow .qb-tab{min-height:0; padding:4px 9px}\n#qb.qb-narrow .qb-tabs{overflow-x:auto; scrollbar-width:none}\n#qb.qb-narrow .qb-tabs::-webkit-scrollbar{display:none}\n#qb.qb-narrow .qb-tabs > *{flex-shrink:0; white-space:nowrap}\n#qb.qb-narrow .qb-tabs .qb-sp{flex:1 0 8px}\n#qb.qb-narrow .qb-body{padding:12px 12px 50px}\n#qb.qb-narrow button.qb-nameb{min-height:0; padding:5px 6px; font-size:15.5px}\n#qb.qb-narrow .qb-def.qb-root button.qb-nameb{font-size:20px}\n#qb.qb-narrow .qb-sent{padding-top:4px; padding-bottom:4px}\n#qb.qb-narrow button.qb-bulb{min-height:0; width:26px; height:30px; padding:0}\n#qb.qb-narrow .qb-quick{flex-wrap:nowrap; overflow-x:auto; padding-bottom:2px; scrollbar-width:none}\n#qb.qb-narrow .qb-quick::-webkit-scrollbar{display:none}\n#qb.qb-narrow .qb-quick button{flex:0 0 auto; border-radius:18px}\n#qb.qb-narrow .qb-chip button{min-height:0; padding:4px 7px}\n#qb.qb-narrow .qb-brow:not(.qb-click) .qb-bextra{display:none}\n#qb.qb-narrow .qb-brow:not(.qb-click) .qb-bname{flex:1 1 0}\n#qb.qb-narrow .qb-brow.qb-click{padding-top:5px; padding-bottom:5px}\n#qb.qb-narrow .qb-brow.qb-click .qb-bname{flex:1 1 100%}\n#qb.qb-narrow .qb-bottom .qb-tabs{overflow:visible}\n#qb.qb-narrow .qb-bottom .qb-tabs .qb-sp{display:none}\n#qb.qb-narrow .qb-bottom .qb-tabs .qb-tools{flex:1 0 100%; padding:2px 0 5px}\n#qb.qb-narrow .qb-brow{min-height:40px}\n#qb.qb-narrow .qb-veil{padding:8px}\n#qb.qb-narrow .qb-grid{grid-template-columns:repeat(2,minmax(0,1fr))}\n#qb.qb-narrow .qb-mrow{grid-template-columns:minmax(0,1fr) auto; margin-bottom:12px}\n#qb.qb-narrow .qb-mrow .qb-murl,#qb.qb-narrow .qb-mrow .qb-mtok{grid-column:1 / 3}\n#qb.qb-narrow .qb-mrow .qb-mname{grid-column:1; grid-row:1}\n#qb.qb-narrow .qb-mrow .qb-mdel{grid-column:2; grid-row:1}\n#qb.qb-narrow .qb-user{max-width:92%}\n/* 프로젝트 파일 보기 */\n#qb .qb-pfile{flex:1 1 0; min-height:0; overflow:auto; padding:12px 22px 60px; position:relative}\n#qb .qb-pfhead{display:flex; flex-wrap:wrap; align-items:center; gap:6px 10px; padding:6px 10px; border:1px solid var(--line2); border-radius:5px; background:var(--warn-bg); color:var(--warn); font-size:12.5px}\n#qb .qb-pfonly{flex:1 1 220px; min-width:0}\n#qb .qb-pfpath{margin:8px 0 12px; font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,\"D2Coding\",monospace; font-size:12px; color:var(--dim); overflow-wrap:anywhere}\n#qb .qb-pfdoc{max-width:860px; line-height:1.7; word-break:keep-all; overflow-wrap:anywhere}\n#qb .qb-h{font-weight:600; margin:20px 0 6px; scroll-margin-top:12px}\n#qb .qb-h1{font-size:21px; margin-top:4px}\n#qb .qb-h2{font-size:16.5px; padding-bottom:3px; border-bottom:1px solid var(--line)}\n#qb .qb-h3{font-size:14.5px}\n#qb .qb-h4,#qb .qb-h5,#qb .qb-h6{font-size:13.5px; color:var(--dim)}\n#qb .qb-p{margin:6px 0}\n#qb .qb-li{position:relative; padding:1px 6px 1px 20px}\n#qb .qb-li::before{content:\"\"; position:absolute; left:8px; top:.74em; width:4px; height:4px; border-radius:50%; background:var(--dim)}\n#qb .qb-li.qb-num-li{padding-left:6px; display:flex; gap:6px}\n#qb .qb-li.qb-num-li::before{display:none}\n#qb .qb-limark{flex:0 0 auto; color:var(--dim); font-variant-numeric:tabular-nums}\n#qb .qb-libody{min-width:0}\n#qb .qb-code{font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,\"D2Coding\",monospace; font-size:12.5px; padding:0 4px; border-radius:3px; background:#17181b; color:#cfd1d6}\n#qb .qb-fence{margin:6px 0; max-height:none}\n#qb .qb-tablebox{overflow-x:auto; margin:8px 0}\n#qb .qb-table{border-collapse:collapse; font-size:13px; font-variant-numeric:tabular-nums}\n#qb .qb-table th,#qb .qb-table td{border:1px solid var(--line2); padding:3px 9px; text-align:left; vertical-align:top; overflow-wrap:normal; word-break:normal}\n#qb .qb-table th{background:var(--panel); font-weight:600}\n#qb .qb-quote{margin:6px 0; padding:2px 10px; border-left:3px solid var(--line2); color:var(--dim)}\n#qb .qb-hr{border:0; border-top:1px solid var(--line); margin:14px 0}\n#qb a.qb-link{color:var(--acc)}\n#qb .qb-row.qb-dir .qb-rowname{color:var(--dim)}\n#qb.qb-narrow .qb-pfile{padding:10px 12px 50px}\n";
// ---------- 바탕: 도우미, 문답 빌더 작업, 브라우저 보관 ----------
// QB_MODE('page' 또는 'confluence'), QB_PROMPT(프롬프트), QB_CSS는 build.py가 이 파일들 앞에 적어 준다.
var CONF = QB_MODE === 'confluence';
var BOX = document.getElementById('qb');
var doc = document;

function el(tag, attrs) {
  var e = doc.createElement(tag), i, k, c;
  if (attrs) for (k in attrs) {
    if (attrs[k] == null || attrs[k] === false) continue;
    if (k === 'cls') e.className = attrs[k];
    else if (k === 'text') e.textContent = attrs[k];
    else if (k.slice(0, 2) === 'on') e.addEventListener(k.slice(2), attrs[k]);
    else if (k === 'disabled' || k === 'checked' || k === 'hidden') e[k] = !!attrs[k];
    else e.setAttribute(k, attrs[k] === true ? '' : attrs[k]);
  }
  for (i = 2; i < arguments.length; i++) {
    c = arguments[i];
    if (c == null || c === false) continue;
    if (Array.isArray(c)) c.forEach(function (x) { if (x != null && x !== false) e.appendChild(typeof x === 'string' ? doc.createTextNode(x) : x); });
    else e.appendChild(typeof c === 'string' ? doc.createTextNode(c) : c);
  }
  return e;
}
function svg(paths) {
  var s = doc.createElementNS('http://www.w3.org/2000/svg', 'svg');
  s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true');
  paths.forEach(function (d) { var p = doc.createElementNS('http://www.w3.org/2000/svg', 'path'); p.setAttribute('d', d); s.appendChild(p); });
  return s;
}
function clear(e) { while (e.firstChild) e.removeChild(e.firstChild); }
function clone(x) { return JSON.parse(JSON.stringify(x)); }
function now() { return Date.now(); }
function composing(e) { return e.isComposing || e.keyCode === 229; }
var TOUCH = !!(window.matchMedia && window.matchMedia('(pointer: coarse)').matches);
var MAC = /Mac|iPhone|iPad/.test(navigator.platform || '');

// 문답 빌더 작업: 문답에 오간 말, 정의 트리, 사용자의 자료, 고유어 후보, 빌드 산출물
var W = { turns: [], defs: [], mats: [], cands: [], outs: [] };
// 화면이 함께 지니는 것
var U = {
  undo: [],            // 되돌리기의 기록 [{why, defs, cands}]
  unit: null,          // 정의 트리 저장에서 연 저장 단위
  dirty: false,        // 저장하지 않은 변경
  wrap: null,          // 새 하위 페이지에 쓸 감싼 모양
  sel: null, selSent: -1,
  edit: false, recent: {}, closed: {},
  tab: 'tree', btab: 'check',
  panes: { left: true, chat: true, bottom: true },
  size: { left: 264, chat: 360, bottom: 168 },
  narrow: false, npane: 'chat', treeDot: false,
  busy: false, io: false,
  log: [],             // 문답 칸에 차례로 보이는 것 {k:'turn'|'note'|'err'}
  armed: {}, menu: false, editing: null,
  sugg: [], missing: 0,
  last: null,          // 다시 받기에 쓸 마지막 차례의 기록 (브라우저 보관에는 남기지 않는다)
  full: false
};
var SIZE0 = { left: 264, chat: 360, bottom: 168 };
var MAXMAT = 200000;

// Claude 안 화면인지
var CL = { inside: !CONF && !!(window.claude && typeof window.claude.use === 'function'), sample: null, downloads: null };

// ---------- 브라우저 보관 ----------
function lsGet(k) { try { return window.localStorage.getItem(k); } catch (e) { return null; } }
function lsSet(k, v) { try { window.localStorage.setItem(k, v); } catch (e) { /* 브라우저가 막아도 그대로 동작 */ } }

function metaOf(name) { var m = doc.querySelector('meta[name="' + name + '"]'); return m ? m.getAttribute('content') || '' : ''; }
function findPageId() {
  try { if (window.AJS && AJS.params && AJS.params.pageId) return String(AJS.params.pageId); } catch (e) {}
  var m = metaOf('ajs-page-id'); if (m) return m;
  var q = /[?&]pageId=(\d+)/.exec(location.search); return q ? q[1] : '';
}
function findContext() {
  try { if (window.AJS && typeof AJS.contextPath === 'function') { var c = AJS.contextPath(); if (typeof c === 'string') return c; } } catch (e) {}
  return metaOf('ajs-context-path') || '';
}
var CF = { pageId: CONF ? findPageId() : '', ctx: CONF ? findContext().replace(/\/$/, '') : '', list: [], space: '' };
var KEY_WORK = CONF ? 'qna-builder-v1:' + CF.pageId : 'qna-builder-v1';
var KEY_LLM = 'qna-builder-llm', KEY_LAYOUT = 'qna-builder-layout', KEY_VIEW = 'qna-builder-view';

function packDefs(defs) { return defs.map(function (d) { return [d.level, d.name, d.sents.slice()]; }); }
function unpackDefs(a) {
  var out = [];
  (Array.isArray(a) ? a : []).forEach(function (x) {
    if (Array.isArray(x) && typeof x[1] === 'string') out.push({ level: Math.max(1, Math.min(6, x[0] | 0 || 1)), name: x[1], sents: (Array.isArray(x[2]) ? x[2] : []).map(function (s) { s = String(s); return /^- /.test(s) ? s : '- ' + s; }) });
  });
  return out;
}
// 작업 파일의 모양
function workFile(skip) {
  var o = { kind: 'qna-builder', turns: W.turns.map(function (t) { return { who: t.who, text: t.text }; }) };
  if (!skip || skip.indexOf('defs') < 0) o.defs = packDefs(W.defs);
  o.mats = clone(W.mats); o.cands = clone(W.cands);
  if (!skip || skip.indexOf('outs') < 0) o.outs = clone(W.outs);
  return o;
}
function pairs(a) { return (Array.isArray(a) ? a : []).filter(function (x) { return Array.isArray(x) && x.length >= 2; }).map(function (x) { return [String(x[0]), String(x[1])]; }); }
function readWork(o, into) {
  into = into || W;
  if (Array.isArray(o.turns)) into.turns = o.turns.filter(function (t) { return t && typeof t.text === 'string'; }).map(function (t) { return { who: t.who === 'user' ? 'user' : 'builder', text: t.text }; });
  if (Array.isArray(o.defs)) into.defs = unpackDefs(o.defs);
  if (Array.isArray(o.mats)) into.mats = pairs(o.mats);
  else if (typeof o.material === 'string' && o.material) into.mats = [['붙여 넣은 글', o.material]];
  if (Array.isArray(o.cands)) into.cands = pairs(o.cands);
  if (Array.isArray(o.outs)) into.outs = pairs(o.outs);
  return into;
}
function emptyWork() { return { turns: [], defs: [], mats: [], cands: [], outs: [] }; }

function saveWork() {
  var o = workFile();
  o.undo = U.undo.map(function (u) { return { why: u.why, defs: packDefs(u.defs), cands: u.cands }; });
  o.unit = U.unit; o.dirty = U.dirty; o.wrap = U.wrap;
  lsSet(KEY_WORK, JSON.stringify(o));
}
function loadWork() {
  var raw = lsGet(KEY_WORK), o;
  if (!raw) return;
  try { o = JSON.parse(raw); } catch (e) { return; }
  if (!o || typeof o !== 'object') return;
  readWork(o);
  if (Array.isArray(o.undo)) U.undo = o.undo.filter(function (u) { return u && Array.isArray(u.defs); }).map(function (u) { return { why: String(u.why || ''), defs: unpackDefs(u.defs), cands: pairs(u.cands) }; }).slice(-20);
  if (o.unit && typeof o.unit === 'object' && typeof o.unit.name === 'string') U.unit = o.unit;
  U.dirty = !!o.dirty;
  if (o.wrap && typeof o.wrap.pre === 'string' && typeof o.wrap.post === 'string') U.wrap = o.wrap;
}
// 문답 빌더 작업이 바뀔 때마다 부른다
// 보내기와 다시 받기 밖의 일로 문답 빌더 작업이 바뀌는 것이므로 마지막 차례의 기록을 지운다
function changed(treeChanged) {
  U.dirty = true;
  if (U.last) { U.last = null; if (E.log) renderLog(); }
  if (treeChanged !== false) afterTree();
  saveWork();
}

// 되돌리기에 쓸 기록
function pushUndo(why) {
  U.undo.push({ why: why, defs: clone(W.defs), cands: clone(W.cands) });
  if (U.undo.length > 20) U.undo.splice(0, U.undo.length - 20);
}

// IndexedDB: 폴더 저장에서 고른 폴더
function idb(mode, fn) {
  return new Promise(function (res) {
    try {
      var rq = window.indexedDB.open('qna-builder', 1);
      rq.onupgradeneeded = function () { rq.result.createObjectStore('kv'); };
      rq.onerror = function () { res(null); };
      rq.onsuccess = function () {
        try {
          var tx = rq.result.transaction('kv', mode), r = fn(tx.objectStore('kv'));
          tx.oncomplete = function () { res(r && r.result); };
          tx.onerror = tx.onabort = function () { res(null); };
        } catch (e) { res(null); }
      };
    } catch (e) { res(null); }
  });
}
function idbGet(k) { return idb('readonly', function (s) { return s.get(k); }); }
function idbSet(k, v) { return idb('readwrite', function (s) { return s.put(v, k); }); }
// ---------- 정의 트리: 글의 모양, 정의 반영, 점검, LLM과 주고받는 글 ----------
var LINK_RE = /\[([^\]]*)\]\(([^)]*)\)/g;
var HEAD_RE = /^(#{1,6})\s+(.+?)\s*$/;

function plain(s) { return s.replace(LINK_RE, '$1'); }          // 링크를 가리키는 말만 남긴 글
function sentBody(s) { return s.replace(/^- /, ''); }
function addrOf(name) { return name.replace(/ /g, '-'); }
function cleanName(s) { return s.replace(/\s+/g, ' ').replace(/^#+\s*/, '').replace(/\s*#+$/, '').trim(); }
function escRe(s) { return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }
function indexOfDef(defs, name) { for (var i = 0; i < defs.length; i++) if (defs[i].name === name) return i; return -1; }
function parentOf(defs, i) { for (var j = i - 1; j >= 0; j--) if (defs[j].level < defs[i].level) return j; return -1; }
function subEnd(defs, i) { var j = i + 1; while (j < defs.length && defs[j].level > defs[i].level) j++; return j; }
function hasKids(defs, i) { return i + 1 < defs.length && defs[i + 1].level > defs[i].level; }
function rootName() { return W.defs.length ? W.defs[0].name : ''; }

// 정의 번호: 정의 트리 레벨 2부터, 위 정의의 번호 뒤에 차례를 이은 번호
function numbersOf(defs) {
  var nums = [], count = [];
  defs.forEach(function (d, i) {
    var p = parentOf(defs, i);
    if (p < 0) { nums.push(''); count[i] = 0; return; }
    count[p] = (count[p] || 0) + 1; count[i] = 0;
    nums.push((nums[p] ? nums[p] + '.' : '') + count[p]);
  });
  return nums;
}

// 정의 트리 글
function treeText(defs) {
  if (!defs.length) return '';
  return defs.map(function (d) {
    return new Array(d.level + 1).join('#') + ' ' + d.name + (d.sents.length ? '\n' + d.sents.join('\n') : '');
  }).join('\n\n') + '\n';
}
function parseTree(text) {
  var defs = [], cur = null;
  String(text).replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n').split('\n').forEach(function (line) {
    var m = HEAD_RE.exec(line);
    if (m) { cur = { level: m[1].length, name: cleanName(m[2]), sents: [] }; defs.push(cur); return; }
    var t = line.trim();
    if (!cur || !t) return;
    cur.sents.push(/^- /.test(t) ? '- ' + t.slice(2).trim() : '- ' + t);
  });
  return defs;
}

// 정의 문장을 링크와 그 밖의 글로 나눈다
function tokensOf(text) {
  var out = [], last = 0, m;
  LINK_RE.lastIndex = 0;
  while ((m = LINK_RE.exec(text))) {
    if (m.index > last) out.push({ t: 'text', s: text.slice(last, m.index) });
    out.push({ t: 'link', word: m[1], href: m[2], raw: m[0] });
    last = m.index + m[0].length;
  }
  if (last < text.length) out.push({ t: 'text', s: text.slice(last) });
  return out;
}
function namesRe(names) {
  var a = names.filter(function (n) { return n; }).slice().sort(function (x, y) { return y.length - x.length; });
  return a.length ? new RegExp(a.map(escRe).join('|'), 'g') : null;
}
// 링크 밖 글에서 다른 정의 이름이 글자 그대로 쓰인 자리를 찾는다. 긴 정의 이름부터, 자기 정의 이름은 빼고.
function linkMissing(sent, self, re) {
  var found = [], out = '';
  tokensOf(sent).forEach(function (tk) {
    if (tk.t === 'link') { out += tk.raw; return; }
    out += re ? tk.s.replace(re, function (n) {
      if (n === self) return n;
      found.push(n);
      return '[' + n + '](#' + addrOf(n) + ')';
    }) : tk.s;
  });
  return { text: out, found: found };
}

var K_UNUSED = '어느 정의 문장에도 쓰이지 않은 정의 이름';
var K_PARENT = '바로 위 정의의 정의 문장에 쓰이지 않은 정의 이름';
var K_DEAD = '가리키는 정의가 없는 링크';
var K_NOLINK = '링크가 빠진 정의 이름';

// 화면의 정의 트리 점검 → 점검 제안의 목록
function checkTree(defs) {
  var out = [], missing = 0;
  var re = namesRe(defs.map(function (d) { return d.name; }));
  var addrs = {}, texts = defs.map(function (d) { return d.sents.map(plain).join('\n'); });
  defs.forEach(function (d) { addrs[addrOf(d.name)] = 1; });
  defs.forEach(function (d, i) {
    if (i > 0 && d.level > 1) {
      var used = false, j;
      for (j = 0; j < defs.length && !used; j++) if (j !== i && texts[j].indexOf(d.name) >= 0) used = true;
      if (!used) out.push({ name: d.name, kind: K_UNUSED, extra: '' });
      else { j = parentOf(defs, i); if (j >= 0 && texts[j].indexOf(d.name) < 0) out.push({ name: d.name, kind: K_PARENT, extra: defs[j].name }); }
    }
    var dead = [], lack = [];
    d.sents.forEach(function (s) {
      tokensOf(s).forEach(function (tk) {
        if (tk.t === 'link' && tk.href.charAt(0) === '#' && !addrs[tk.href.slice(1)] && dead.indexOf(tk.href.slice(1)) < 0) dead.push(tk.href.slice(1));
      });
      var r = linkMissing(s, d.name, re);
      missing += r.found.length;
      r.found.forEach(function (n) { if (lack.indexOf(n) < 0) lack.push(n); });
    });
    dead.forEach(function (h) { out.push({ name: d.name, kind: K_DEAD, extra: h }); });
    if (lack.length) out.push({ name: d.name, kind: K_NOLINK, extra: lack.join(', ') });
  });
  return { list: out, missing: missing };
}
// 점검 제안을 LLM에게 주는 글
function suggText() {
  var n = 0; W.defs.forEach(function (d) { n += d.sents.length; });
  return ['정의 ' + W.defs.length + ', 정의 문장 ' + n + ', 제안 ' + U.sugg.length].concat(U.sugg.map(suggLine)).join('\n');
}
function suggLine(s) { return '- ' + s.name + ': ' + s.kind + (s.extra ? ' (' + s.extra + ')' : ''); }
// 링크 걸기
function linkAll(defs) {
  var re = namesRe(defs.map(function (d) { return d.name; })), n = 0;
  defs.forEach(function (d) {
    d.sents = d.sents.map(function (s) { var r = linkMissing(s, d.name, re); n += r.found.length; return r.text; });
  });
  return n;
}

// ---------- 정의 반영 ----------
function sameList(a, b) { return a.length === b.length && a.every(function (x, i) { return x === b[i]; }); }
function moveDef(defs, i, pName) {
  var cut = defs.splice(i, subEnd(defs, i) - i), p = indexOfDef(defs, pName);
  var delta = Math.min(6, defs[p].level + 1) - cut[0].level;
  cut.forEach(function (d) { d.level = Math.max(1, Math.min(6, d.level + delta)); });
  Array.prototype.splice.apply(defs, [subEnd(defs, p), 0].concat(cut));
}
// LLM이 낸 정의 하나 it { name, parent, sents, del }를 지금의 정의 트리에 갈아 끼운다.
// parent는 바로 위 정의의 정의 이름 (없이 왔으면 null). 추가하거나 고친 정의 이름을 recent에 적는다.
// 돌려주는 것: did 한 일의 목록, lost 찾지 못한 parent의 값 (없으면 null), under 놓은 자리의 정의 이름
function applyDef(defs, it, recent) {
  var did = [], j, i = indexOfDef(defs, it.name), p, e;
  var pName = it.parent == null || it.parent === '' ? null : it.parent, lost = null;
  if (pName !== null && indexOfDef(defs, pName) < 0) { lost = pName; pName = null; }
  function out() { return { did: did, lost: lost, under: lost === null ? '' : underOf(defs, it.name) }; }
  if (!defs.length) {
    if (it.del) return out();
    defs.push({ level: 1, name: it.name, sents: it.sents.slice() }); recent[it.name] = 1; did.push('추가');
    return out();
  }
  if (it.del) {
    if (i > 0 && defs[i].level > 1) {
      for (j = i + 1, e = subEnd(defs, i); j < e; j++) defs[j].level--;
      defs.splice(i, 1); did.push('삭제');
    }
    lost = null;
    return out();
  }
  if (i >= 0) {
    if (it.sents.length && !sameList(defs[i].sents, it.sents)) { defs[i].sents = it.sents.slice(); recent[it.name] = 1; did.push('정의 문장 교체'); }
    if (pName !== null && i > 0 && defs[i].level > 1) {
      p = indexOfDef(defs, pName);
      if (p !== parentOf(defs, i) && !(p >= i && p < subEnd(defs, i))) { moveDef(defs, i, pName); recent[it.name] = 1; did.push('이동'); }
    }
    return out();
  }
  p = pName !== null ? indexOfDef(defs, pName) : -1;
  if (p < 0) {
    for (j = 0; j < defs.length; j++) if (defs[j].sents.some(function (s) { return plain(s).indexOf(it.name) >= 0; })) { p = j; break; }
    if (p < 0) p = 0;
  }
  defs.splice(subEnd(defs, p), 0, { level: Math.min(6, defs[p].level + 1), name: it.name, sents: it.sents.slice() });
  recent[it.name] = 1; did.push('추가');
  return out();
}
function underOf(defs, name) { var i = indexOfDef(defs, name), p = i < 0 ? -1 : parentOf(defs, i); return p < 0 ? '' : defs[p].name; }
function dropCandsThatAreDefs() {
  W.cands = W.cands.filter(function (c) { return indexOfDef(W.defs, c[0]) < 0; });
}

// ---------- 고유어 후보 받기 ----------
function sentText() { return W.defs.map(function (d) { return d.sents.map(plain).join('\n'); }).join('\n'); }
// 고유어 하나를 받는다. 받았으면 true
function takeCand(word, at, all) {
  if (all == null) all = sentText();
  if (!word || word.length > 30) return false;
  if (all.indexOf(word) < 0) return false;
  if (indexOfDef(W.defs, word) >= 0) return false;
  if (W.cands.some(function (c) { return c[0] === word; })) return false;
  if (indexOfDef(W.defs, at) < 0) at = '';
  W.cands.push([word, at]);
  return true;
}

// ---------- 빌드 산출물 받기 ----------
// 파일 이름과 내용 하나를 빌드 산출물로 받는다. 받았으면 [파일 이름, 내용], 아니면 null
function takeOut(name, text) {
  name = String(name == null ? '' : name).replace(/^[#`*\s]+/, '').replace(/[#`*\s]+$/, '');
  var body = String(text == null ? '' : text).replace(/\r\n?/g, '\n').split('\n');
  while (body.length && !body[0].trim()) body.shift();
  while (body.length && !body[body.length - 1].trim()) body.pop();
  if (body.length >= 2 && /^```/.test(body[0].trim()) && body[body.length - 1].trim() === '```') body = body.slice(1, -1);
  var content = body.join('\n').replace(/\s+$/, '');
  if (!name || !content.trim()) return null;
  content += '\n';
  var at = -1;
  W.outs.forEach(function (o, k) { if (o[0] === name) at = k; });
  if (at >= 0) W.outs[at][1] = content; else W.outs.push([name, content]);
  return [name, content];
}

// ---------- 생각 걸러 내기 ----------
var TH_OPEN = /<(think|thinking|reasoning|thought)>/i, TH_CLOSE = /<\/(think|thinking|reasoning|thought)>/i;
function stripThink(text) {
  var o, c, rest, guard = 0;
  while (guard++ < 1000) {
    o = TH_OPEN.exec(text);
    if (!o) break;
    rest = text.slice(o.index + o[0].length);
    c = TH_CLOSE.exec(rest);
    if (!c) break;
    text = text.slice(0, o.index) + rest.slice(c.index + c[0].length);
  }
  // 닫는 표시만 남았으면 그 앞을, 여는 표시만 남았으면 그 뒤를 모두 뺀다
  var last = -1, re = new RegExp(TH_CLOSE.source, 'ig'), m;
  while ((m = re.exec(text))) last = m.index + m[0].length;
  if (last >= 0) text = text.slice(last);
  o = TH_OPEN.exec(text);
  if (o) text = text.slice(0, o.index);
  return text;
}
// 닫히지 않은 생각 표시 안의 글 (없으면 null)
function openThought(text) {
  var o, c, rest, guard = 0;
  while (guard++ < 1000) {
    o = TH_OPEN.exec(text);
    if (!o) return null;
    rest = text.slice(o.index + o[0].length);
    c = TH_CLOSE.exec(rest);
    if (!c) return rest;
    text = rest.slice(c.index + c[0].length);
  }
  return null;
}
// 답의 글이 조각의 목록으로 오면 글 조각만 잇는다
function contentText(c) {
  if (typeof c === 'string') return c;
  if (Array.isArray(c)) return c.map(function (p) {
    if (typeof p === 'string') return p;
    if (p && (p.type == null || p.type === 'text' || p.type === 'output_text') && typeof p.text === 'string') return p.text;
    return '';
  }).join('');
  return '';
}

// 조금씩 받는 동안의 모습: 지금 하는 일과 그때까지 받은 LLM의 말
// calls는 그때까지 모은 tool_calls, last는 방금 온 조각이 도구 호출이면 그 차례 (아니면 -1)
function progressOf(content, reasoning, calls, last) {
  var vis = stripThink(content), say = vis.trim();
  if (calls && last >= 0 && calls[last]) {
    if (calls[last].function.name !== 'write_definitions') return { state: 'text', say: say };
    var before = 0, i, names = argNames(calls[last].function.arguments);
    for (i = 0; i < last; i++) if (calls[i] && calls[i].function.name === 'write_definitions') before += argNames(calls[i].function.arguments).length;
    if (!names.length) return { state: 'def', name: '', count: 0, say: say };
    return { state: 'def', name: names[names.length - 1], count: before + names.length, say: say };
  }
  var th = openThought(content);
  if (th !== null) return { state: 'think', text: th, say: say };
  if (!vis.trim()) return reasoning ? { state: 'think', text: reasoning, say: '' } : { state: 'wait', say: '' };
  return { state: 'text', say: say };
}
// 도구 호출의 인자로 모은 글에서 "name" 뒤에 :와 닫는 따옴표까지 온 글들
function argNames(text) {
  var re = /"name"\s*:\s*"((?:[^"\\]|\\.)*)"/g, out = [], m, v;
  while ((m = re.exec(String(text || '')))) {
    try { v = JSON.parse('"' + m[1] + '"'); } catch (e) { v = m[1]; }
    out.push(String(v));
  }
  return out;
}

// 정의마다 정의_트리 디렉토리에서 본 정의 모양 파일의 경로. 정의 트리 나누기가 쓰는 경로와 같다
function defPaths(defs) {
  var out = [], dir = [];
  defs.forEach(function (d, i) {
    var p = parentOf(defs, i), name = mfFileName(d.name);
    if (p < 0) { dir[i] = ''; out.push(MF_README); }
    else if (hasKids(defs, i)) { dir[i] = dir[p] + name + '/'; out.push(dir[i] + MF_README); }
    else out.push(dir[p] + name + '.md');
  });
  return out;
}

// ---------- 정의 골라 건네기 ----------
// 정의 트리 글이 PICK_AT 자를 넘으면 정의 이름 목록과 고른 정의만 LLM 입력에 적는다
var PICK_AT = 20000;
// 최상위 정의, 씨앗 정의와 그 바로 위 정의, 바로 아래 정의, 정의 문장의 링크가 가리키는 정의의 차례 번호
function pickAround(defs, seeds) {
  var on = {}, byAddr = {};
  if (defs.length) on[0] = 1;
  defs.forEach(function (d, i) { var a = addrOf(d.name); if (!(a in byAddr)) byAddr[a] = i; });
  seeds.forEach(function (i) {
    if (i < 0 || i >= defs.length) return;
    on[i] = 1;
    var p = parentOf(defs, i), j, m;
    if (p >= 0) on[p] = 1;
    for (j = i + 1; j < defs.length && defs[j].level > defs[i].level; j++) if (defs[j].level === defs[i].level + 1) on[j] = 1;
    defs[i].sents.forEach(function (s) {
      LINK_RE.lastIndex = 0;
      while ((m = LINK_RE.exec(s))) if (m[2].charAt(0) === '#' && byAddr[m[2].slice(1)] != null) on[byAddr[m[2].slice(1)]] = 1;
    });
  });
  return Object.keys(on).map(Number).sort(function (a, b) { return a - b; });
}
// 씨앗 정의: 사용자가 고른 정의, 사용자의 말에 이름이 든 정의, 이 차례에 LLM이 쓴 정의
function pickSeeds(defs, said) {
  var seeds = [], text = String(said || '');
  if (U.sel != null) seeds.push(indexOfDef(defs, U.sel));
  defs.forEach(function (d, i) { if (i && (U.recent[d.name] || (d.name.length > 1 && text.indexOf(d.name) >= 0))) seeds.push(i); });
  return seeds;
}
function defText(d) { return new Array(d.level + 1).join('#') + ' ' + d.name + (d.sents.length ? '\n' + d.sents.join('\n') : ''); }
function pickedTree(defs, said) {
  var whole = treeText(defs);
  if (whole.length <= PICK_AT) return whole;
  var at = pickAround(defs, pickSeeds(defs, said));
  return ['정의 트리가 길어 정의 이름 목록과 고른 정의만 적습니다. 다른 정의는 read_definitions 도구로 읽습니다.', '',
    '정의 이름 목록 (정의 ' + defs.length + '개)',
    defs.map(function (d) { return new Array(d.level + 1).join('#') + ' ' + d.name; }).join('\n'), '',
    '고른 정의 (정의 ' + at.length + '개)',
    at.map(function (i) { return defText(defs[i]); }).join('\n\n')].join('\n') + '\n';
}
// 정의 읽기 행동: 쉼표나 줄로 나눈 정의 이름마다 그 정의의 글
function readDefs(defs, value) {
  var names = String(value || '').split(/[,\n]/).map(function (x) { return cleanName(x); }).filter(function (x) { return x; });
  if (!defs.length) return '정의가 없습니다.';
  if (!names.length) return '정의 이름이 없습니다. names에 읽을 정의 이름을 쉼표로 나누어 적어 주세요.';
  return names.map(function (n) { var i = indexOfDef(defs, n); return i < 0 ? '「' + n + '」이라는 정의가 없습니다.' : defText(defs[i]); }).join('\n\n');
}

// ---------- LLM 입력 ----------
function section(name, body) { return '===' + name + '===\n' + (body && body.trim() ? body.replace(/\s+$/, '') : '(없음)'); }
function buildInput(ctx) {
  var parts = [
    section('사용자의 자료', W.mats.map(function (m) { return '자료 이름: ' + m[0] + '\n' + m[1].replace(/\s+$/, ''); }).join('\n\n')),
    section('문답', W.turns.map(function (t) { return (t.who === 'user' ? '사용자: ' : '문답 빌더: ') + t.text; }).join('\n\n')),
    section('정의 트리', pickedTree(W.defs, ctx.said)),
    section('고유어 후보', W.cands.map(function (c) { return c[0] + ' | ' + c[1]; }).join('\n')),
    section('지금의 빌드 산출물', W.outs.map(function (o) { return '파일 이름: ' + o[0] + '\n' + o[1].replace(/\s+$/, ''); }).join('\n\n')),
    section('정의 트리 점검 도구의 제안', ctx.sugg || '')
  ];
  parts.push(section('사용자의 말', ctx.said));
  return QB_PROMPT.replace(/\s+$/, '') + '\n\n' + parts.join('\n\n') + '\n';
}

// 용어 풀이: 문답 빌더 프롬프트에 든 정의의 정의 문장
var GLOSS = (function () {
  var g = {};
  parseTree(QB_PROMPT).forEach(function (d) { if (!g[d.name]) g[d.name] = d.sents.map(function (s) { return plain(sentBody(s)); }); });
  return g;
})();
// ---------- LLM 연결: 설정, LLM 요청, 스트리밍, MCP 연결, 화면의 도구, 화면 행동, 보내기 ----------
var CFG = { url: '', model: '', key: '', remember: false, stream: true, effort: '', temperature: '', top_p: '', max_tokens: '', extra: '', mcp: [] };
var MCP = { sig: null, servers: [], status: '' };
// inside: Claude 안 화면의 보내기인지, calls: 이 보내기에서 execute가 불린 횟수, done: 이 보내기에서 수행한 도구 호출의 수,
// defs: 이 보내기에서 정의 쓰기 도구로 받은 name이 있는 항목의 수
var RUN = { ctl: null, says: [], partial: '', inside: false, calls: 0, done: 0, defs: 0, names: [], read: null, capped: false };

function fail(msg) { var e = new Error(msg); e.qb = msg; return e; }
// 요청 다시 보내기로 한 번 더 보낼 실패
function failAgain(msg) { var e = fail(msg); e.again = true; return e; }
function isAbort(e) { return !!e && (e.name === 'AbortError' || (RUN.ctl && RUN.ctl.signal.aborted)); }

// ---------- 설정 기억 ----------
function loadCfg() {
  var o; try { o = JSON.parse(lsGet(KEY_LLM) || 'null'); } catch (e) { o = null; }
  if (!o || typeof o !== 'object') return;
  ['url', 'model', 'key', 'effort', 'temperature', 'top_p', 'max_tokens', 'extra'].forEach(function (k) { if (o[k] != null) CFG[k] = String(o[k]); });
  CFG.remember = !!o.remember;
  if (o.stream === false) CFG.stream = false;
  var list = [];
  if (Array.isArray(o.mcp)) o.mcp.forEach(function (m, i) {
    if (!m || typeof m !== 'object') return;
    var h = {}, k; if (m.headers && typeof m.headers === 'object') for (k in m.headers) h[k] = String(m.headers[k] == null ? '' : m.headers[k]);
    list.push({ name: String(m.name || 'mcp' + (i + 1)), url: String(m.url || ''), headers: h });
  });
  else {
    // 옛 설정: 한 줄에 하나씩 적힌 MCP 주소와 그 뒤의 토큰
    var old = typeof o.mcp === 'string' ? o.mcp : typeof o.mcpUrls === 'string' ? o.mcpUrls : typeof o.mcps === 'string' ? o.mcps : '';
    old.split('\n').forEach(function (line) {
      var p = line.trim().split(/\s+/);
      if (!p[0]) return;
      var m = { name: 'mcp' + (list.length + 1), url: p[0], headers: {} };
      if (p[1]) m.headers.Authorization = 'Bearer ' + p.slice(1).join(' ').replace(/^Bearer\s+/i, '');
      list.push(m);
    });
  }
  CFG.mcp = list;
}
function saveCfg() {
  var o = { url: CFG.url, model: CFG.model, key: CFG.remember ? CFG.key : '', remember: CFG.remember, stream: CFG.stream,
    effort: CFG.effort, temperature: CFG.temperature, top_p: CFG.top_p, max_tokens: CFG.max_tokens, extra: CFG.extra,
    mcp: CFG.mcp.map(function (m) {
      var h = {}, k; for (k in m.headers) h[k] = CFG.remember ? m.headers[k] : '';
      return { name: m.name, url: m.url, headers: h };
    }) };
  lsSet(KEY_LLM, JSON.stringify(o));
}

// ---------- mcp.json 형식 ----------
function stripJsonc(text) {
  var out = '', i = 0, n = text.length, c, d;
  while (i < n) {
    c = text[i]; d = text[i + 1];
    if (c === '"') {
      var j = i + 1;
      while (j < n && text[j] !== '"') j += text[j] === '\\' ? 2 : 1;
      out += text.slice(i, j + 1); i = j + 1;
    } else if (c === '/' && d === '/') { while (i < n && text[i] !== '\n') i++; }
    else if (c === '/' && d === '*') { i += 2; while (i < n && !(text[i] === '*' && text[i + 1] === '/')) i++; i += 2; }
    else { out += c; i++; }
  }
  // 끝 쉼표
  var res = '', k = 0, inStr = false;
  for (k = 0; k < out.length; k++) {
    c = out[k];
    if (inStr) { res += c; if (c === '\\') { res += out[++k] || ''; } else if (c === '"') inStr = false; continue; }
    if (c === '"') { inStr = true; res += c; continue; }
    if (c === ',') { var m = /^\s*[}\]]/.exec(out.slice(k + 1)); if (m) continue; }
    res += c;
  }
  return res;
}
function readMcpJson(text) {
  var o = JSON.parse(stripJsonc(String(text).replace(/^\uFEFF/, '')));
  if (!o || typeof o !== 'object' || Array.isArray(o)) throw new Error('mcp.json');
  var servers = o.servers && typeof o.servers === 'object' ? o.servers : o.mcpServers && typeof o.mcpServers === 'object' ? o.mcpServers : o;
  var list = [], skipped = 0, hasVar = false, name;
  for (name in servers) {
    var s = servers[name];
    if (!s || typeof s !== 'object') continue;
    var url = typeof s.url === 'string' && s.url ? s.url : typeof s.serverUrl === 'string' ? s.serverUrl : '';
    if (!url) { skipped++; continue; }
    var h = {}, k;
    if (s.headers && typeof s.headers === 'object') for (k in s.headers) { h[k] = String(s.headers[k]); if (h[k].indexOf('${') >= 0) hasVar = true; }
    list.push({ name: name, url: url, headers: h });
  }
  return { list: list, skipped: skipped, hasVar: hasVar };
}
function mcpJsonText() {
  var servers = {};
  CFG.mcp.forEach(function (m) {
    var s = { type: 'http', url: m.url };
    if (Object.keys(m.headers).length) s.headers = m.headers;
    servers[m.name] = s;
  });
  return JSON.stringify({ servers: servers }, null, 2);
}

// ---------- MCP 연결 ----------
function mcpUnreach(url) { return 'MCP 주소 ' + url + '에 닿지 못했습니다. 주소가 맞는지, 그 MCP가 이 페이지에서 오는 요청을 받아 주는지 확인해 주세요. 다른 도메인의 MCP가 받아 주지 않으면 중계 프로그램(mcp_relay)을 켜고 그 주소를 적어 주세요.'; }
async function rpc(sv, method, params, signal, isNote) {
  var url = sv.cfg.url, body = { jsonrpc: '2.0', method: method }, id = null;
  if (!isNote) { id = ++sv.id; body.id = id; }
  if (params !== undefined) body.params = params;
  function post(withVer) {
    var h = { 'Content-Type': 'application/json', 'Accept': 'application/json, text/event-stream' }, k;
    for (k in sv.cfg.headers) if (sv.cfg.headers[k]) h[k] = sv.cfg.headers[k];
    if (sv.session) h['Mcp-Session-Id'] = sv.session;
    if (withVer) h['MCP-Protocol-Version'] = sv.ver;
    return fetch(url, { method: 'POST', headers: h, body: JSON.stringify(body), signal: signal });
  }
  var res, withVer = sv.inited && !sv.noVer;
  try { res = await post(withVer); }
  catch (e) {
    if (isAbort(e)) throw e;
    if (!withVer) throw fail(mcpUnreach(url));
    // 브라우저가 MCP-Protocol-Version 헤더가 든 요청을 막으면 그 헤더를 빼고 한 번 더
    try { res = await post(false); sv.noVer = true; }
    catch (e2) { if (isAbort(e2)) throw e2; throw fail(mcpUnreach(url)); }
  }
  if (method === 'initialize') { try { sv.session = res.headers.get('Mcp-Session-Id') || ''; } catch (e3) { sv.session = ''; } }
  var text = ''; try { text = await res.text(); } catch (e4) { if (isAbort(e4)) throw e4; }
  function statusErr(st) {
    var t = st === '빈 답' ? '' : text.trim();
    return fail('MCP ' + url + '가 ' + method + ' 요청에 ' + st + '로 답했습니다.' + (t ? ' MCP가 보낸 글: ' + t.slice(0, 300) : '') +
      (sv.inited && !sv.session ? ' 첫 요청의 답에서 Mcp-Session-Id를 읽지 못했습니다. 다른 도메인의 MCP이면 그 MCP가 Access-Control-Expose-Headers에 Mcp-Session-Id를 넣어 주어야 합니다.' : ' 주소와 키를 확인해 주세요.'));
  }
  if (!res.ok) throw statusErr(res.status);
  if (isNote) return null;
  if (!text.trim()) throw statusErr('빈 답');
  var msg = null;
  if (/text\/event-stream/i.test(res.headers.get('Content-Type') || '')) {
    text.replace(/\r\n?/g, '\n').split('\n\n').forEach(function (ev) {
      var data = ev.split('\n').filter(function (l) { return /^data:/.test(l); }).map(function (l) { return l.slice(5).replace(/^ /, ''); }).join('\n');
      if (!data) return;
      try { var j = JSON.parse(data); if (j && j.id === id) msg = j; } catch (e5) {}
    });
  } else { try { msg = JSON.parse(text); } catch (e6) { msg = null; } }
  if (!msg || typeof msg !== 'object') throw statusErr('빈 답');
  if (msg.error) throw fail('MCP ' + url + '가 요청을 받아들이지 않았습니다. ' + (msg.error.message != null ? String(msg.error.message) : ''));
  return msg.result || {};
}
function mcpSig() { return JSON.stringify(CFG.mcp.filter(function (m) { return m.url.trim(); }).map(function (m) { return [m.name, m.url, m.headers]; })); }
async function mcpConnect(signal) {
  var sig = mcpSig();
  if (sig === MCP.sig) return;
  var list = CFG.mcp.filter(function (m) { return m.url.trim(); }), servers = [], failed = false, i;
  for (i = 0; i < list.length; i++) {
    var m = list[i], sv = { cfg: { url: m.url.trim(), headers: m.headers }, n: i + 1, session: '', ver: '2025-03-26', inited: false, noVer: false, id: 0, tools: [] };
    try {
      if (Object.keys(m.headers).some(function (k) { return m.headers[k].indexOf('${') >= 0; }))
        throw fail('MCP ' + sv.cfg.url + '의 headers에 ${input:…}이 남아 있습니다. 설정에서 토큰으로 바꿔 적어 주세요.');
      var init = await rpc(sv, 'initialize', { protocolVersion: '2025-03-26', capabilities: {}, clientInfo: { name: 'qna-builder', version: '1' } }, signal);
      if (init && typeof init.protocolVersion === 'string' && init.protocolVersion) sv.ver = init.protocolVersion;
      sv.inited = true;
      await rpc(sv, 'notifications/initialized', undefined, signal, true);
      var tl = await rpc(sv, 'tools/list', {}, signal);
      sv.tools = (Array.isArray(tl.tools) ? tl.tools : []).filter(function (t) { return t && typeof t.name === 'string'; }).map(function (t) {
        var nm = t.name.replace(/[^A-Za-z0-9_-]/g, '_');
        if (list.length >= 2 || SCREEN_TOOL_NAMES[nm] === 1) nm = 'm' + sv.n + '_' + nm;
        return { name: t.name, llm: nm.slice(0, 64), description: t.description || '', schema: t.inputSchema || { type: 'object', properties: {} } };
      });
      servers.push(sv);
    } catch (e) {
      if (isAbort(e)) throw e;
      failed = true;
      showErr(e.qb || '답을 받지 못했습니다. 다시 보내 주세요.');
    }
  }
  MCP.servers = servers;
  MCP.sig = failed ? null : sig;
  var n = 0; servers.forEach(function (s) { n += s.tools.length; });
  MCP.status = list.length ? 'MCP ' + servers.length + '곳에 붙었습니다. 도구 ' + n + '개.' : '';
  renderStatus(); renderSettingsStatus();
}
function mcpTools() {
  var out = [];
  MCP.servers.forEach(function (sv) { sv.tools.forEach(function (t) { out.push({ type: 'function', function: { name: t.llm, description: t.description, parameters: t.schema } }); }); });
  return out;
}
function mcpFind(name) {
  var found = null;
  MCP.servers.forEach(function (sv) { sv.tools.forEach(function (t) { if (!found && t.llm === name) found = { tool: t, sv: sv }; }); });
  return found;
}
// MCP 도구 부르기
async function callMcp(found, args, signal) {
  showNote('MCP 도구 ' + found.tool.name + '를 불렀습니다.');
  var r;
  try { r = await rpc(found.sv, 'tools/call', { name: found.tool.name, arguments: args }, signal); }
  catch (e2) { if (isAbort(e2)) throw e2; return '도구를 부르지 못했습니다. ' + (e2.qb || ''); }
  var text = (Array.isArray(r.content) ? r.content : []).filter(function (c) { return c && c.type === 'text' && typeof c.text === 'string'; }).map(function (c) { return c.text; }).join('\n');
  if (!text) text = '(글이 없는 답)';
  if (r.isError) text = '도구가 실패했습니다. ' + text;
  return text;
}

// ---------- 화면의 도구 ----------
function toolOf(name, desc, props, required) {
  var params = { type: 'object', properties: props };
  if (required && required.length) params.required = required;
  return { type: 'function', function: { name: name, description: desc, parameters: params } };
}
var TOOL_DEFS = toolOf('write_definitions', '이번에 작성하거나 수정한 정의를 정의 트리에 반영한다. 정의를 추가, 수정, 이동, 삭제할 때마다 부른다. 답의 글에만 적은 정의는 반영되지 않는다. 고치지 않은 정의는 넣지 않는다.', {
  definitions: { type: 'array', description: '반영할 정의의 목록. 위 정의를 아래 정의보다 먼저 적는다', items: { type: 'object', properties: {
    name: { type: 'string', description: '정의 이름. 앞에 #을 붙이지 않는다' },
    parent: { type: 'string', description: '바로 위 정의의 정의 이름. 새 정의에는 꼭 적는다. 이미 있는 정의를 다른 정의 아래로 옮길 때도 적는다. 최상위 정의에는 적지 않는다' },
    sentences: { type: 'array', items: { type: 'string' }, description: '이 정의의 정의 문장 전체. 한 항목에 정의 문장 하나. 정의 문장은 명사로 끝낸다. "~다"로 끝내지 않는다. 보기 「손님이 찾아갈 날짜를 선택」. 다른 정의의 정의 이름은 [정의 이름](#정의-이름) 모양의 링크로 적는다. 앞에 - 를 붙이지 않는다. 적으면 이 정의의 정의 문장이 모두 이 목록으로 바뀐다. 생략하면 정의 문장이 그대로 남는다' },
    delete: { type: 'boolean', description: 'true이면 이 정의 하나를 삭제한다' }
  }, required: ['name'] } }
}, ['definitions']);
var TOOL_TERMS = toolOf('suggest_terms', '정의 문장에서 뽑은 고유어를 고유어 후보로 넘긴다. 사용자가 고유어를 뽑으라고 할 때 부른다. 정의 문장에 쓰인 글자 그대로 적는다.', {
  terms: { type: 'array', description: '고유어 후보의 목록', items: { type: 'object', properties: {
    term: { type: 'string', description: '정의 문장에 쓰인 글자 그대로의 고유어' },
    definition: { type: 'string', description: '그 고유어가 쓰인 정의 문장이 속한 정의의 정의 이름' }
  }, required: ['term'] } }
}, ['terms']);
var TOOL_OUT = toolOf('write_build_output', '제작하거나 수정한 빌드 산출물 파일 하나를 넘긴다. 파일이 여럿이면 파일마다 한 번씩 부른다. 같은 파일 이름이 이미 있으면 내용이 바뀐다.', {
  filename: { type: 'string', description: '파일 이름' },
  content: { type: 'string', description: '파일의 내용 전체' }
}, ['filename', 'content']);
// MCP 도구의 이름과 겹치는지 볼 화면의 도구 이름
var SCREEN_TOOL_NAMES = { write_definitions: 1, suggest_terms: 1, write_build_output: 1, read_url: 1, read_confluence_page: 1, list_confluence_children: 1, search_confluence: 1, list_folder_files: 1, read_folder_file: 1, check_definition_tree: 1 };
// 화면 행동의 도구: 설명은 풀이, 인자의 뜻은 값
function actionTool(a) {
  var props = {};
  if (a.arg) props[a.arg] = { type: 'string', description: a.value };
  return toolOf(a.tool, a.desc, props, a.arg && a.need ? [a.arg] : null);
}
// 화면의 도구: 정의 쓰기, 고유어 후보, 빌드 산출물, 지금 수행할 수 있는 화면 행동, MCP로 받은 도구의 차례
function screenTools() {
  return [TOOL_DEFS, TOOL_TERMS, TOOL_OUT].concat(actionList().map(actionTool)).concat(mcpTools());
}
// Claude에게 묻기의 tools: 같은 도구 이름, 도구의 설명, 인자의 JSON Schema를 {name, description, inputSchema, execute}의 모양으로
function claudeTools(signal) {
  return screenTools().map(function (t) {
    var name = t.function.name;
    return { name: name, description: t.function.description, inputSchema: t.function.parameters, execute: function (input) { return claudeExecute(name, input, signal); } };
  });
}
// Claude의 도구 실행: Claude가 부른 execute 안에서 도구 호출 수행을 하고 결과 글을 돌려준다
async function claudeExecute(name, input, signal) {
  if (signal.aborted) { var ab = new Error('멈췄습니다.'); ab.name = 'AbortError'; throw ab; }
  RUN.calls++;
  if (RUN.calls > 8) {
    if (!RUN.capped) { RUN.capped = true; showNote('행동을 여덟 번 되풀이해 멈췄습니다.'); }
    return '도구를 여덟 번 불러 더 수행하지 않습니다. 사용자에게 할 말을 적어 주세요.';
  }
  var isDefs = name === 'write_definitions';
  if (!isDefs) progShow({ state: 'text', say: RUN.partial });
  RUN.names = []; RUN.read = null;
  var result = String(await runCall(name, input, signal, null));
  if (isDefs && RUN.names.length) {
    RUN.defs += RUN.names.length;
    progShow({ state: 'def', name: RUN.names[RUN.names.length - 1], count: RUN.defs, say: RUN.partial });
  }
  // 읽은 글을 사용자의 자료에 넣은 결과에는 읽은 글을 잇는다
  if (RUN.read && RUN.read.head === result) return RUN.read.full;
  return result.slice(0, 60000);
}
function asList(v) { return Array.isArray(v) ? v : v && typeof v === 'object' ? [v] : []; }
function bareName(v) { return typeof v === 'string' || typeof v === 'number' ? String(v).replace(/^[#\s]+/, '').replace(/\s+/g, ' ').trim() : ''; }
// 정의 쓰기 도구
function runWriteDefs(args) {
  var list = args.definitions, before = treeText(W.defs), lines = [], done = [], n = 0, same = 0;
  RUN.names = [];
  // 목록이 JSON 글로 온 것도 받는다
  if (typeof list === 'string') { try { list = JSON.parse(list); } catch (e) { list = []; } }
  asList(list).forEach(function (d) {
    var name = d && typeof d === 'object' ? bareName(d.name) : '';
    if (!name) { lines.push('- (정의 이름 없음) | 건너뜀'); return; }
    var sents = d.sentences;
    if (typeof sents === 'string') sents = sents.split('\n');
    sents = (Array.isArray(sents) ? sents : []).map(function (x) { return String(x == null ? '' : x).replace(/\s+/g, ' ').trim().replace(/^[-*] /, '').replace(/^[-*]$/, '').trim(); })
      .filter(function (x) { return x; }).map(function (x) { return '- ' + x; });
    var del = d.delete === true || d.delete === 'true';
    var r = applyDef(W.defs, { name: name, parent: bareName(d.parent), sents: sents, del: del }, U.recent);
    n++; RUN.names.push(name);
    if (!r.did.length) same++;
    if (!del) done.push(name);
    lines.push('- ' + name + ' | ' + (r.did.length ? r.did.join(', ') : '그대로') + (r.lost !== null && r.under ? ' | 바로 위 정의 「' + r.lost + '」이 없어 「' + r.under + '」 아래에 둠' : ''));
  });
  dropCandsThatAreDefs();
  afterDefs(before);
  if (!n) return '바뀐 내용이 없습니다. name이 있는 항목이 없어 반영한 정의가 없습니다. definitions의 항목마다 name을 적어 다시 불러 주세요.';
  var out = [same === n ? '바뀐 내용이 없습니다. 넘긴 정의 ' + n + '개가 모두 지금의 정의 트리와 같습니다. 고칠 정의는 sentences에 고친 정의 문장 전체를 적어 다시 불러 주세요.' : '정의 ' + n + '개를 반영했습니다.'].concat(lines);
  var sugg = U.sugg.filter(function (s) { return done.indexOf(s.name) >= 0; });
  if (sugg.length) out = out.concat(['', '정의 트리 점검 도구의 제안'], sugg.map(suggLine));
  return out.join('\n');
}
// 고유어 후보 도구
function runTerms(args) {
  var list = args.terms, n = 0, no = [], all = sentText();
  if (typeof list === 'string') { try { list = JSON.parse(list); } catch (e) { list = [list]; } }
  (Array.isArray(list) ? list : asList(list)).forEach(function (t) {
    var word = typeof t === 'string' ? t.trim() : t && typeof t === 'object' && t.term != null ? String(t.term).trim() : '';
    if (!word) return;
    if (takeCand(word, t && typeof t === 'object' ? bareName(t.definition) : '', all)) n++; else no.push(word);
  });
  if (n) U.btab = 'cands';
  U.dirty = true; saveWork(); renderAll();
  return (n ? '고유어 후보 ' + n + '개를 받았습니다.' : '바뀐 내용이 없습니다. 받은 고유어 후보가 없습니다.') + (no.length ? ' 받지 않은 말은 ' + no.join(', ') + '입니다. 정의 문장에 글자 그대로 쓰인 서른 글자 이하의 새 말만 받습니다.' : '');
}
// 빌드 산출물 도구
function runOut(args) {
  var old = {};
  W.outs.forEach(function (x) { old[x[0]] = x[1]; });
  var o = takeOut(args.filename, args.content);
  if (!o) return '파일 이름이나 내용이 비어 받지 못했습니다.';
  if (Object.prototype.hasOwnProperty.call(old, o[0]) && old[o[0]] === o[1]) return '바뀐 내용이 없습니다. 빌드 산출물 「' + o[0] + '」이 지금 내용과 같습니다.';
  U.tab = 'outs';
  U.dirty = true; saveWork(); renderAll();
  return '빌드 산출물 「' + o[0] + '」을 받았습니다 (' + o[1].length + '자).';
}
// 정의 트리가 바뀌었으면 점검을 다시 하고 화면에 그린다
function afterDefs(before) {
  if (treeText(W.defs) !== before) {
    if (U.narrow && U.npane !== 'center') U.treeDot = true;
    afterTree();
  }
  U.dirty = true; saveWork();
  renderAll();
}
// 도구 호출 수행: 도구 이름과 인자로 호출 하나를 수행하고 결과 글을 돌려준다.
// count.acts는 이 답에서 수행한 화면 행동의 수 (Claude 안 화면은 count 없이 불러 이 상한을 쓰지 않는다)
var BAD_ARGS = '인자가 JSON으로 읽히지 않아 수행하지 않았습니다. 인자 전체를 JSON 객체 하나로 고쳐 같은 도구를 다시 불러 주세요.';
var CUT_ARGS = '답이 길이 한도에서 끊겨 인자가 끝까지 오지 않았습니다. 수행하지 않았습니다. 한 번에 넘기는 내용을 줄여 다시 불러 주세요. write_definitions는 정의를 더 적게 나눠 여러 번 부르면 됩니다.';
// 인자의 글이 JSON으로 읽히는지 (없거나 빈 글은 빈 객체로 받는다)
function argsReadable(a) {
  if (typeof a !== 'string' || !a.trim()) return true;
  try { JSON.parse(a); return true; } catch (e) { return false; }
}
async function runCall(name, args, signal, count) {
  var need, act, found, i;
  var builtin = name === 'write_definitions' ? TOOL_DEFS : name === 'suggest_terms' ? TOOL_TERMS : name === 'write_build_output' ? TOOL_OUT : null;
  if (!builtin) {
    act = actionList().filter(function (a) { return a.tool === name; })[0];
    if (!act) found = mcpFind(name);
    if (!act && !found) return '그런 이름의 도구가 없습니다.';
  }
  if (args == null || (typeof args === 'string' && !args.trim())) args = {};
  else if (typeof args === 'string') { try { args = JSON.parse(args); } catch (e) { return BAD_ARGS; } }
  // 정의의 목록만 온 것도 받는다
  if (builtin === TOOL_DEFS && Array.isArray(args)) args = { definitions: args };
  if (!args || typeof args !== 'object' || Array.isArray(args)) args = {};
  need = builtin ? builtin.function.parameters.required : act ? (act.arg && act.need ? [act.arg] : []) : found.tool.schema && Array.isArray(found.tool.schema.required) ? found.tool.schema.required : [];
  for (i = 0; i < need.length; i++) if (args[need[i]] == null) return need[i] + ' 값이 없습니다.';
  if (act && count) {
    if (count.acts >= 8) return '한 번에 여덟 개까지만 수행합니다.';
    count.acts++;
  }
  // 여기부터가 수행한 도구 호출
  RUN.done++;
  if (builtin === TOOL_DEFS) return runWriteDefs(args);
  if (builtin === TOOL_TERMS) return runTerms(args);
  if (builtin === TOOL_OUT) return runOut(args);
  if (act) {
    return runAction(act, act.arg && args[act.arg] != null ? String(args[act.arg]).trim() : '', signal);
  }
  return callMcp(found, args, signal);
}

// ---------- LLM 요청 ----------
function extraValues() {
  var o = {}, t;
  if (CFG.effort.trim()) o.reasoning_effort = CFG.effort.trim();
  ['temperature', 'top_p', 'max_tokens'].forEach(function (k) {
    t = CFG[k].trim();
    if (t && !isNaN(Number(t))) o[k] = Number(t);
  });
  t = CFG.extra.trim();
  if (t) {
    var j; try { j = JSON.parse(t); } catch (e) { j = null; }
    if (!j || typeof j !== 'object' || Array.isArray(j)) throw fail('설정의 그 밖의 값이 JSON 객체가 아닙니다. { }로 감싼 JSON으로 적어 주세요.');
    for (var k in j) o[k] = j[k];
  }
  return o;
}
function llmUrl() {
  var u = CFG.url.trim().replace(/\/+$/, '');
  return /\/chat\/completions$/.test(u) ? u : u + '/chat/completions';
}
var LLM_UNREACH = 'LLM 주소에 닿지 못했습니다. 주소가 맞는지, 이 페이지에서 그 주소로 보내는 것이 막혀 있지 않은지 확인해 주세요.';
var LLM_BAD_URL = 'LLM 주소는 http:// 또는 https:// 가운데 하나로 시작해야 합니다. LLM 설정에서 주소를 고쳐 주세요.';
var NO_ANSWER = '답을 받지 못했습니다. 다시 보내 주세요.';
var EMPTY_ANSWER = '빈 답을 받았습니다. 다시 보내 주세요.';
var LLM_CUT = '답을 받다가 연결이 끊겼습니다. 다시 보내 주세요.';
var LLM_UNREAD = 'LLM의 답을 읽지 못했습니다. 주소가 OpenAI 호환 형식의 LLM인지 확인해 주세요.';
// 다시 보낼 상태 번호
var AGAIN_STATUS = { 408: 1, 500: 1, 502: 1, 503: 1, 504: 1 };
function normCalls(list) {
  return (Array.isArray(list) ? list : []).filter(function (c) { return c && typeof c === 'object'; }).map(function (c, n) {
    var f = c.function && typeof c.function === 'object' ? c.function : {}, a = f.arguments;
    return { id: c.id ? String(c.id) : 'call_' + n, type: 'function', function: { name: typeof f.name === 'string' ? f.name : '', arguments: typeof a === 'string' ? a : a == null ? '' : JSON.stringify(a) } };
  });
}
// LLM 요청 한 번. onDelta(답의 글, 생각, 모은 tool_calls, 방금 온 조각이 도구 호출이면 그 차례 아니면 -1)
async function llmOnce(messages, signal, onDelta) {
  var body = { messages: messages }, ex = extraValues(), k;
  if (CFG.model.trim()) body.model = CFG.model.trim();
  body.tools = screenTools();
  if (CFG.stream) body.stream = true;
  for (k in ex) body[k] = ex[k];
  var h = { 'Content-Type': 'application/json' };
  if (CFG.key) h.Authorization = 'Bearer ' + CFG.key;
  var res;
  try { res = await fetch(llmUrl(), { method: 'POST', headers: h, body: JSON.stringify(body), signal: signal }); }
  catch (e) { if (isAbort(e)) throw e; throw failAgain(LLM_UNREACH); }
  if (!res.ok) {
    var t = ''; try { t = (await res.text()).trim(); } catch (e2) { if (isAbort(e2)) throw e2; }
    var er = fail(/tool/i.test(t) ? 'LLM이 도구 호출(tools)을 받지 못했습니다 (' + res.status + '). 이 화면은 도구 호출로 정의를 받습니다. 도구 호출을 받는 모델이나 서버로 바꿔 주세요. LLM이 보낸 글: ' + t.slice(0, 300) :
      'LLM이 ' + res.status + '로 답했습니다.' + (t ? ' LLM이 보낸 글: ' + t.slice(0, 300) : '') + ' 주소, 모델, 키와 함께 보내는 값을 확인해 주세요.');
    er.again = AGAIN_STATUS[res.status] === 1;
    throw er;
  }
  // finish: 답이 끝난 까닭 (choices[0].finish_reason)
  var out = { content: '', reasoning: '', calls: [], finish: '' };
  if (/text\/event-stream/i.test(res.headers.get('Content-Type') || '')) {
    // 조금씩 오는 답
    var reader = res.body.getReader(), dec = new TextDecoder('utf-8'), buf = '', done = false;
    var take = function (line) {
      if (!/^data:/.test(line)) return;
      var data = line.slice(5).trim();
      if (!data) return;
      if (data === '[DONE]') { done = true; return; }
      var j; try { j = JSON.parse(data); } catch (e3) { return; }
      var ch = j && j.choices && j.choices[0];
      if (!ch) return;
      if (ch.finish_reason) out.finish = String(ch.finish_reason);
      var d = ch.delta || ch.message;
      if (!d) return;
      out.content += contentText(d.content);
      var r = d.reasoning_content != null ? d.reasoning_content : d.reasoning;
      if (typeof r === 'string') out.reasoning += r;
      var last = -1;
      (Array.isArray(d.tool_calls) ? d.tool_calls : []).forEach(function (tc, n) {
        if (!tc || typeof tc !== 'object') return;
        var idx = typeof tc.index === 'number' ? tc.index : n, c = out.calls[idx];
        last = idx;
        if (!c) c = out.calls[idx] = { id: '', type: 'function', function: { name: '', arguments: '' } };
        if (tc.id) c.id = tc.id;
        if (tc.function) {
          if (typeof tc.function.name === 'string') c.function.name += tc.function.name;
          if (typeof tc.function.arguments === 'string') c.function.arguments += tc.function.arguments;
          else if (tc.function.arguments && typeof tc.function.arguments === 'object') c.function.arguments = JSON.stringify(tc.function.arguments);
        }
      });
      if (onDelta) onDelta(out.content, out.reasoning, out.calls, last);
    };
    try {
      while (!done) {
        var chunk = await reader.read();
        if (chunk.done) break;
        buf += dec.decode(chunk.value, { stream: true });
        var lines = buf.split(/\r?\n/);
        buf = lines.pop();
        lines.forEach(take);
      }
    } catch (e6) { if (isAbort(e6)) throw e6; }
    if (!done && buf) take(buf);
    try { reader.cancel().catch(function () {}); } catch (e4) {}
    // 받다가 끊김: [DONE] 줄과 finish_reason이 든 조각을 모두 받지 못한 채 연결이 끝남
    if (!done && !out.finish) {
      var cut = failAgain(LLM_CUT);
      cut.said = stripThink(out.content).replace(/\r\n?/g, '\n').trim();
      throw cut;
    }
    out.calls = normCalls(out.calls);
  } else {
    var j2; try { j2 = await res.json(); } catch (e5) { if (isAbort(e5)) throw e5; throw failAgain(LLM_UNREAD); }
    var ch0 = j2 && j2.choices && j2.choices[0], msg = ch0 && ch0.message;
    // message가 없는 답은 빈 답
    if (msg && typeof msg === 'object') {
      if (ch0.finish_reason) out.finish = String(ch0.finish_reason);
      out.content = contentText(msg.content);
      out.calls = normCalls(msg.tool_calls);
      if (onDelta) onDelta(out.content, '', out.calls, -1);
    }
  }
  return out;
}
// 빈 답: 생각 걸러 내기를 거친 답의 글이 비어 있고 도구 호출도 없는 답
function emptyAnswer(a) { return !a.calls.length && !stripThink(a.content).trim(); }
// 요청 다시 보내기의 1초. 기다리는 동안 멈추기를 누르면 다시 보내는 일을 취소한다
function waitAgain(signal) {
  return new Promise(function (res, rej) {
    var t = 0;
    function ab() { clearTimeout(t); var e = new Error('멈췄습니다.'); e.name = 'AbortError'; rej(e); }
    if (signal.aborted) { ab(); return; }
    t = setTimeout(function () { signal.removeEventListener('abort', ab); res(); }, 1000);
    signal.addEventListener('abort', ab);
  });
}
// LLM 요청 하나와 요청 다시 보내기: 빈 답과 서버 오류에 같은 요청을 한 번 더 보낸다
async function llmAsk(messages, signal, onDelta) {
  try {
    var a = await llmOnce(messages, signal, onDelta);
    // 이 보내기에서 수행한 도구 호출이 있으면 글도 도구 호출도 없는 답은 차례의 끝이다
    if (!emptyAnswer(a) || RUN.done) return a;
  } catch (e) { if (isAbort(e) || !e.again) throw e; }
  // 받다가 끊긴 답의 글과 도구 호출의 조각을 버린다
  RUN.partial = '';
  progStart(true);
  await waitAgain(signal);
  return llmOnce(messages, signal, onDelta);
}
// Claude에게 묻기: 묻는 자리에 LLM 입력 전체를 글 하나로 넘기고 tools, onText, signal을 함께 준다. 돌려주는 것은 {text, truncated}
async function askClaude(sample, input, signal) {
  try {
    var r = await sample(input, { tools: claudeTools(signal), onText: claudeText, signal: signal });
    return { text: r && typeof r.text === 'string' ? r.text : typeof r === 'string' ? r : '', truncated: !!(r && r.truncated) };
  } catch (e) {
    if (isAbort(e)) throw e;
    var er = fail(e && e.code === 'rate_limited' ? '잠시 뒤에 다시 보내 주세요. 지금은 너무 자주 물었습니다.' :
      e && e.code === 'not_granted' ? 'Claude에게 묻는 일을 허락해야 문답을 진행할 수 있습니다.' : NO_ANSWER);
    // rate_limited와 not_granted가 아닌 거절은 요청 다시 보내기로 한 번 더 묻는다
    er.again = er.qb === NO_ANSWER;
    // 거절에 든 글은 그때까지 받은 LLM의 말
    if (e && typeof e.text === 'string') er.said = stripThink(e.text).trim();
    throw er;
  }
}
// Claude 답 받기: onText의 text는 지금까지의 답의 글 전체. Thinking...인 동안은 답의 글로 받지 않는다
function claudeText(o) {
  if (!o || typeof o.text !== 'string' || !RUN.ctl || RUN.ctl.signal.aborted) return;
  if (o.text === 'Thinking...') { progShow({ state: 'think', text: '', say: RUN.partial }); return; }
  RUN.partial = stripThink(o.text).trim();
  progShow({ state: 'text', say: RUN.partial });
}

// ---------- 화면 행동 ----------
// 화면 행동마다 행동 이름, 값, 풀이, 도구 이름, 인자 (need: 꼭 있어야 하는 인자인지)
function actionList() {
  var a = [{ name: 'URL 읽기', value: '주소', tool: 'read_url', arg: 'url', need: true, desc: CONF ? '이 Confluence의 페이지와 이 화면이 읽을 수 있는 주소를 읽는다' : '이 화면이 읽을 수 있는 주소를 읽는다. 막힌 주소가 많다', run: actUrl }];
  if (CONF) a.push({ name: 'Confluence 페이지 읽기', value: '페이지 id 또는 제목', tool: 'read_confluence_page', arg: 'page', need: true, desc: '이 Confluence의 페이지 본문을 읽는다', run: actCfPage });
  if (CONF && CF.pageId) a.push({ name: 'Confluence 하위 페이지 목록', value: '페이지 id. 비우면 이 페이지', tool: 'list_confluence_children', arg: 'page_id', need: false, desc: '하위 페이지의 id와 제목을 받는다', run: actCfChildren });
  if (CONF) a.push({ name: 'Confluence 검색', value: '찾을 말', tool: 'search_confluence', arg: 'query', need: true, desc: '이 Confluence에서 그 말이 든 페이지의 id와 제목을 받는다', run: actCfSearch });
  if (FS.dir) {
    a.push({ name: '폴더 파일 목록', value: '하위 경로. 비우면 폴더 전체', tool: 'list_folder_files', arg: 'path', need: false, desc: '사용자가 연 폴더의 파일 경로를 받는다', run: actDirList });
    a.push({ name: '폴더 파일 읽기', value: '파일 경로', tool: 'read_folder_file', arg: 'path', need: true, desc: '사용자가 연 폴더의 파일을 읽는다', run: actDirRead });
  }
  if (treeText(W.defs).length > PICK_AT) a.push({ name: '정의 읽기', value: '읽을 정의 이름. 여럿이면 쉼표로 나눔', tool: 'read_definitions', arg: 'names', need: true, desc: '정의 트리에서 그 이름의 정의를 정의 문장까지 읽는다', run: actReadDefs });
  a.push({ name: '정의 트리 점검', value: '', tool: 'check_definition_tree', arg: '', need: false, desc: '정의 트리 점검 도구의 제안을 받는다', run: actCheck });
  return a;
}
async function runAction(act, value, signal) {
  showNote('행동: ' + act.name + (value ? ' ' + value : ''));
  try { return await act.run(value, signal); }
  catch (e) { if (isAbort(e)) throw e; return '행동을 수행하지 못했습니다.'; }
}
// 읽은 글을 사용자의 자료에 넣고 결과 글을 돌려준다
function putMat(name, text) {
  var n = text.length, kept = n > MAXMAT ? text.slice(0, MAXMAT) : text, at = -1;
  W.mats.forEach(function (m, i) { if (m[0] === name) at = i; });
  if (at >= 0) W.mats[at][1] = kept; else W.mats.push([name, kept]);
  // 화면 행동이 읽어 넣은 자료는 그 차례의 일이므로 마지막 차례의 기록을 지우는 changed를 부르지 않는다
  U.dirty = true; saveWork(); renderMats(); renderStatus();
  var head = '읽어서 사용자의 자료 「' + name + '」에 넣었습니다 (' + n + '자' + (n > MAXMAT ? ', 앞의 ' + MAXMAT + '자만' : '') + ').';
  // Claude 안 화면은 새로 만든 LLM 입력을 주지 못하므로 결과의 아래 줄부터 읽은 글을 앞 6만 자까지 잇는다
  if (RUN.inside) RUN.read = { head: head, full: '읽어서 사용자의 자료 「' + name + '」에 넣었습니다 (' + n + '자' + (n > 60000 ? ', 결과에는 앞의 60000자만' : '') + ').\n' + kept.slice(0, 60000) };
  return head;
}
// html로 온 글에서 스크립트와 꾸밈 규칙을 빼고 글만 남긴다
var BLOCKS = { P: 1, DIV: 1, LI: 1, TR: 1, H1: 1, H2: 1, H3: 1, H4: 1, H5: 1, H6: 1, UL: 1, OL: 1, TABLE: 1, SECTION: 1, ARTICLE: 1, HEADER: 1, FOOTER: 1, PRE: 1, BLOCKQUOTE: 1, DT: 1, DD: 1, TITLE: 1 };
function nodeText(node, keepRaw) {
  var out = '';
  (function walk(n) {
    var c;
    for (c = n.firstChild; c; c = c.nextSibling) {
      if (c.nodeType === 3) { out += c.nodeValue; continue; }
      if (c.nodeType !== 1) continue;
      var tag = c.tagName.toUpperCase();
      if (tag === 'SCRIPT' || tag === 'STYLE' || tag === 'NOSCRIPT' || tag === 'TEMPLATE') continue;
      if (tag === 'BR') { out += '\n'; continue; }
      if (keepRaw && tag === keepRaw) { out += '\n' + c.textContent + '\n'; continue; }
      var block = BLOCKS[tag] || tag === 'TD' || tag === 'TH';
      if (BLOCKS[tag]) out += '\n';
      walk(c);
      if (tag === 'TD' || tag === 'TH') out += '\t';
      else if (block) out += '\n';
    }
  })(node);
  return out.replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
}
function htmlToText(html) {
  var d = new DOMParser().parseFromString(html, 'text/html');
  return nodeText(d.documentElement || d);
}
async function actUrl(value, signal) {
  var u;
  try { u = new URL(value); } catch (e) { return '주소가 아닙니다.'; }
  if (u.protocol !== 'http:' && u.protocol !== 'https:') return 'http와 https 주소만 읽습니다.';
  var same = u.origin === location.origin;
  if (CONF && same) {
    var pid = u.searchParams.get('pageId');
    if (pid && /^\d+$/.test(pid)) return actCfPage(pid, signal);
    var rel = u.pathname.indexOf(CF.ctx) === 0 ? u.pathname.slice(CF.ctx.length) : u.pathname;
    var m = /^\/display\/([^\/]+)\/([^\/]+)\/?$/.exec(rel);
    if (m) return cfReadByTitle(decodeURIComponent(m[2].replace(/\+/g, ' ')), decodeURIComponent(m[1]), signal);
  }
  var res;
  try { res = await fetch(u.href, { credentials: same ? 'same-origin' : 'omit', signal: signal }); }
  catch (e2) {
    if (isAbort(e2)) throw e2;
    return '이 화면에서는 읽을 수 없는 주소입니다. 읽어 주는 MCP 도구가 있으면 그 도구를 쓰고, 없으면 사용자에게 내용을 붙여 달라고 하세요.';
  }
  if (!res.ok) return '주소가 ' + res.status + '로 답했습니다.';
  var text = await res.text();
  if (/html/i.test(res.headers.get('Content-Type') || '') || /^\s*<(!doctype|html)/i.test(text)) text = htmlToText(text);
  return putMat(value, text);
}
function actReadDefs(value) { return readDefs(W.defs, value); }
function actCheck() {
  if (!W.defs.length) return '정의가 없습니다.';
  return suggText();
}

// ---------- 보내기 ----------
async function send(text, opt) {
  text = String(text == null ? '' : text).trim();
  if (!text || U.busy) return false;
  if (!CL.inside) {
    saveCfg();
    if (!CFG.url.trim()) { showErr('LLM 설정에 주소를 적어 주세요.'); openSettings(); return false; }
    if (!/^(https?:\/\/|\/)/i.test(CFG.url.trim())) { showErr(LLM_BAD_URL); openSettings(); return false; }
    try { extraValues(); } catch (e0) { showErr(e0.qb); return false; }
  }
  cancelEdit();
  if (opt && opt.redo) restoreLast(opt.redo);
  pushUndo(text.slice(0, 40));
  // 다시 받기에 쓸 마지막 차례의 기록: 사용자의 말을 문답에 넣기 바로 앞의 문답 빌더 작업 전체와 보낸 말
  U.last = { text: text, sugg: !!(opt && opt.sugg), nTurns: W.turns.length, nLog: U.log.length, defs: clone(W.defs), mats: clone(W.mats), cands: clone(W.cands), outs: clone(W.outs) };
  W.turns.push({ who: 'user', text: text });
  U.log.push({ k: 'turn', t: W.turns[W.turns.length - 1] });
  if (opt && opt.box) { E.say.value = ''; sizeSay(); }
  U.dirty = true; saveWork();
  U.busy = true; U.recent = {}; U.menu = false;
  RUN.ctl = new AbortController(); RUN.says = []; RUN.partial = '';
  RUN.inside = false; RUN.calls = 0; RUN.done = 0; RUN.defs = 0; RUN.names = []; RUN.read = null; RUN.capped = false;
  var signal = RUN.ctl.signal, sugg = opt && opt.sugg ? suggText() : '';
  renderAll(); scrollLog(true); focusSay();
  progStart();
  function endTurn() { if (RUN.says.length) { W.turns.push({ who: 'builder', text: RUN.says.join('\n\n') }); U.log.push({ k: 'turn', t: W.turns[W.turns.length - 1] }); } }
  try {
    var sample = CL.inside ? await CL.ready : null, round, i;
    if (!sample) {
      if (!CFG.url.trim()) { var er = fail('LLM 설정에 주소를 적어 주세요.'); er.settings = true; throw er; }
      await mcpConnect(signal);
    }
    if (sample) {
      // Claude 안 화면: 한 번만 묻고 도구의 되풀이는 Claude에게 맡긴다
      RUN.inside = true;
      // 빈 답과 거절에는 execute가 한 번도 불리지 않은 때에만 같은 LLM 입력으로 한 번 더 묻는다
      var input = buildInput({ sugg: sugg, said: text }), got = null, tries;
      for (tries = 0; ; tries++) {
        try {
          got = await askClaude(sample, input, signal);
          if (tries || RUN.calls || stripThink(got.text).trim()) break;
        } catch (e1) { if (isAbort(e1) || tries || RUN.calls || !e1.again) throw e1; }
        RUN.partial = '';
        progStart(true);
        await waitAgain(signal);
      }
      RUN.partial = '';
      var said = stripThink(got.text).replace(/\r\n?/g, '\n').trim();
      if (said) RUN.says.push(said);
      if (got.truncated) showNote('답이 길어 끝이 잘렸습니다.');
    } else {
      // Claude 밖 화면: 답의 tool_calls를 수행하고 다시 묻는다
      var messages = [{ role: 'user', content: '' }];
      for (round = 1; round <= 8; round++) {
        messages[0].content = buildInput({ sugg: sugg, said: text });
        progStart();
        var ans = await llmAsk(messages, signal, function (c, r, calls, last) { var p = progressOf(c, r, calls, last); RUN.partial = p.say; progShow(p); });
        RUN.partial = '';
        var vis = stripThink(ans.content).replace(/\r\n?/g, '\n');
        if (vis.trim()) RUN.says.push(vis.trim());
        // 길이 한도에서 끊긴 답
        var cutAnswer = ans.finish === 'length';
        if (!ans.calls.length) { if (cutAnswer && vis.trim()) showNote('답이 길어 끝이 잘렸습니다.'); break; }
        progStart();
        messages.push({ role: 'assistant', content: ans.content || '', tool_calls: ans.calls });
        var count = { acts: 0 };
        for (i = 0; i < ans.calls.length; i++) {
          // 끊긴 답의 마지막 도구 호출은 인자가 끝까지 오지 않았을 수 있다. 읽히는 호출은 그대로 수행한다
          var result = cutAnswer && i === ans.calls.length - 1 && !argsReadable(ans.calls[i].function.arguments) ? CUT_ARGS :
            await runCall(ans.calls[i].function.name, ans.calls[i].function.arguments, signal, count);
          messages.push({ role: 'tool', tool_call_id: ans.calls[i].id, content: String(result).slice(0, 60000) });
        }
        if (round === 8) { showNote('행동을 여덟 번 되풀이해 멈췄습니다.'); break; }
      }
    }
    if (!RUN.says.length) {
      // 받은 LLM의 말도 수행한 도구 호출도 없으면 문답 빌더의 말을 적지 않고 알린다
      if (!RUN.done) throw fail(EMPTY_ANSWER);
      RUN.says.push('정의 트리를 고쳤습니다.');
    }
    endTurn();
  } catch (e) {
    if (isAbort(e)) {
      if (RUN.partial) RUN.says.push(RUN.partial);
      endTurn();
      showNote('멈췄습니다.');
    } else {
      if (e && e.said) RUN.says.push(e.said);
      endTurn();
      showErr(e && e.qb ? e.qb : NO_ANSWER);
      if (e && e.settings) openSettings();
    }
  }
  U.busy = false; RUN.ctl = null; RUN.partial = ''; RUN.inside = false;
  progEnd();
  U.dirty = true; saveWork();
  renderAll(); focusSay();
  return true;
}
function stopSend() { if (RUN.ctl) RUN.ctl.abort(); }

// ---------- 다시 받기 ----------
// 문답 빌더 작업 전체를 마지막 차례의 기록에 든 모습으로 되돌린다. 그 차례의 사용자의 말과 문답 빌더의 말도 문답에서 뺀다
function restoreLast(rec) {
  pushUndo('다시 받기');
  W.turns.length = Math.min(W.turns.length, rec.nTurns);
  W.defs = rec.defs; W.mats = rec.mats; W.cands = rec.cands; W.outs = rec.outs;
  U.log.length = Math.min(U.log.length, rec.nLog);
  U.recent = {};
  afterTree();
  U.log.push({ k: 'note', text: '답을 버리고 다시 받습니다.' });
}
function redo() {
  if (U.busy) { showNote(BUSY_NOTE); return; }
  var rec = U.last;
  if (!rec) return;
  if (U.narrow && U.npane !== 'chat') U.npane = 'chat';
  send(rec.text, { sugg: rec.sugg, redo: rec });
}
// ---------- 여러 파일 정의 트리: 정의 트리 나누기, 정의 트리 합치기, 파일 묶기 ----------
// 나눈 결과와 합친 결과는 skill/src/scripts/여러_파일_정의_트리.py와 글자까지 같아야 한다.
var MF_DIR = '정의_트리', MF_README = 'README.md';
var MF_HEAD = /^(#{1,6}) +(.+)$/, MF_ITEM = /^\d+\. \[([^\[\]]+)\]\(([^()\s]+)\)$/, MF_SCHEME = /^[A-Za-z][A-Za-z0-9+.-]*:/;
function mfLink() { return /\[([^\[\]]+)\]\(([^()\s]*)\)/g; }
function mfStop(msg) { var e = new Error(msg); e.mf = msg; return e; }

// 경로는 `/`로 나눈 글이고 하위 폴더를 뿌리로 본다
function mfNorm(path) {
  var out = [];
  String(path).split('/').forEach(function (p) {
    if (!p || p === '.') return;
    if (p === '..' && out.length && out[out.length - 1] !== '..') out.pop(); else out.push(p);
  });
  return out;
}
function mfJoinPath(a, b) { return mfNorm((a ? a + '/' : '') + b).join('/'); }
function mfDirname(path) { var i = path.lastIndexOf('/'); return i < 0 ? '' : path.slice(0, i); }
function mfRel(target, start) {
  var t = mfNorm(target), s = mfNorm(start), i = 0;
  while (i < t.length && i < s.length && t[i] === s[i] && t[i] !== '..') i++;
  var out = [];
  for (var j = i; j < s.length; j++) out.push('..');
  out = out.concat(t.slice(i));
  return out.length ? out.join('/') : '.';
}
function mfOther(target) { return !target || target.charAt(0) === '#' || target.charAt(0) === '/' || MF_SCHEME.test(target); }
function mfAddress(name) { return name.split(' ').join('-'); }
function mfFileName(name) { return name.replace(/[ \/\\:*?"<>|]/g, '_'); }
function mfDropBlank(lines) { lines = lines.slice(); if (lines.length && !lines[lines.length - 1].trim()) lines.pop(); return lines; }
function mfOutside(line, change) { return line.split('`').map(function (p, i) { return i % 2 ? p : change(p); }).join('`'); }
function mfWalk(top, out) { out = out || []; out.push(top); top.children.forEach(function (c) { mfWalk(c, out); }); return out; }
function mfDef(level, name) { return { level: level, name: name, body: [], children: [], parent: null, path: null, inside: false }; }

// 정의 트리 나누기: 정의 트리 글 → { 정의_트리 디렉토리에서 본 경로: 글 }
function mfSplit(text) {
  var top = null, stack = [], cur = null, fence = false;
  String(text).split('\n').forEach(function (line) {
    var bar = /^\s*```/.test(line), m = fence || bar ? null : MF_HEAD.exec(line);
    if (bar) fence = !fence;
    if (!m) {
      if (!cur) { if (line.trim()) throw mfStop('첫 정의 이름 줄 앞에 글이 있습니다: ' + line); return; }
      cur.body.push(line); return;
    }
    var level = m[1].length, name = m[2].trim(), d = mfDef(level, name);
    if (!top) {
      if (level !== 1) throw mfStop('첫 정의 이름 줄은 # 한 개로 시작해야 합니다: ' + line);
      top = d;
    } else {
      if (level === 1) throw mfStop('최상위 정의가 둘 이상입니다: ' + name);
      if (level > cur.level + 1) throw mfStop('정의 트리 레벨이 한 번에 둘 이상 깊어집니다: ' + name);
      while (stack[stack.length - 1].level >= level) stack.pop();
      d.parent = stack[stack.length - 1]; d.parent.children.push(d);
    }
    stack.push(d); cur = d;
  });
  if (!top) throw mfStop('정의 이름 줄이 없습니다.');
  var every = mfWalk(top);
  every.forEach(function (d) { d.body = mfDropBlank(d.body); });
  top.path = MF_README;
  every.forEach(function (d) {
    var folder = mfDirname(d.path), seen = {};
    d.children.forEach(function (c) {
      var name = mfFileName(c.name);
      if (Object.prototype.hasOwnProperty.call(seen, name)) throw mfStop('같은 디렉토리에 파일 이름이 같은 정의가 둘 있습니다: ' + c.name);
      if (name === 'README' && !c.children.length) throw mfStop('정의 이름 README는 파일 이름 README.md와 겹칩니다.');
      seen[name] = 1;
      c.path = mfJoinPath(folder, c.children.length ? name + '/' + MF_README : name + '.md');
    });
  });
  var byAddress = {};
  every.forEach(function (d) { var a = mfAddress(d.name); if (!Object.prototype.hasOwnProperty.call(byAddress, a)) byAddress[a] = d; });
  var files = {};
  every.forEach(function (d) {
    var folder = mfDirname(d.path), fileDir = mfJoinPath(MF_DIR, folder);
    function change(part) {
      return part.replace(mfLink(), function (all, label, target) {
        if (target.charAt(0) === '#') {
          var key = target.slice(1);
          if (!Object.prototype.hasOwnProperty.call(byAddress, key)) return all;
          return '[' + label + '](' + mfRel(byAddress[key].path, folder) + ')';
        }
        if (mfOther(target)) return all;
        var i = target.indexOf('#'), path = i < 0 ? target : target.slice(0, i), rest = i < 0 ? '' : target.slice(i);
        if (!path) return all;
        // 정의 트리 글이 하위 폴더의 정의_트리.md에 놓였다고 보고 새 파일의 자리에 맞춘다
        return '[' + label + '](' + mfRel(path, fileDir) + rest + ')';
      });
    }
    var lines = ['# ' + d.name].concat(d.body.map(function (line) { return mfOutside(line, change); }));
    if (d.children.length) {
      lines.push('');
      d.children.forEach(function (c, i) { lines.push((i + 1) + '. [' + c.name + '](' + mfRel(c.path, folder) + ')'); });
    }
    files[d.path] = lines.join('\n') + '\n';
  });
  return files;
}

// 정의 트리 합치기: { 정의_트리 디렉토리에서 본 경로: 글 } → { text, notes }
function mfMerge(files) {
  var notes = [], paths = Object.keys(files).filter(function (p) { return /\.md$/i.test(p); });
  function has(p) { return Object.prototype.hasOwnProperty.call(files, p); }
  function readFile(path, level) {
    var lines = files[path].replace(/^\uFEFF/, '').replace(/\r\n/g, '\n').split('\n');
    if (lines.length && lines[lines.length - 1] === '') lines.pop();
    var first = null, base = 0, stack = [], cur = null, fence = false;
    lines.forEach(function (line) {
      var bar = /^\s*```/.test(line), m = fence || bar ? null : MF_HEAD.exec(line);
      if (bar) fence = !fence;
      if (!m) {
        if (!cur) { if (line.trim()) notes.push(path + ': 정의 이름 줄 앞의 글을 건너뜀'); return; }
        cur.body.push(line); return;
      }
      var count = m[1].length, name = m[2].trim();
      if (!first) { first = mfDef(level, name); base = count; first.path = path; stack = [first]; cur = first; return; }
      var d = mfDef(Math.min(Math.max(level + count - base, level + 1), stack[stack.length - 1].level + 1), name);
      d.path = path; d.inside = true;
      while (stack[stack.length - 1].level >= d.level) stack.pop();
      d.parent = stack[stack.length - 1]; d.parent.children.push(d);
      stack.push(d); cur = d;
    });
    if (!first) { notes.push(path + ': 정의 이름 줄이 없어 건너뜀'); return null; }
    var inside = mfWalk(first);
    inside.slice(0, -1).forEach(function (d) { d.body = mfDropBlank(d.body); });
    return first;
  }
  function readFolder(folder, level) {
    var readme = mfJoinPath(folder, MF_README);
    if (!has(readme)) { notes.push((folder || '.') + ': README.md가 없어 건너뜀'); return null; }
    var d = readFile(readme, level);
    if (!d) return null;
    var listed = [], body = d.body;
    if (!d.children.length) {
      var cut = body.length;
      while (cut > 0 && MF_ITEM.test(body[cut - 1])) cut--;
      listed = body.slice(cut).map(function (line) { return MF_ITEM.exec(line)[2]; });
      d.body = listed.length ? mfDropBlank(body.slice(0, cut)) : body;
    }
    // 이 디렉토리 바로 아래의 md 파일과 md 파일이 든 디렉토리
    var waiting = {}, names = {}, pre = folder ? folder + '/' : '';
    paths.forEach(function (p) {
      if (p.slice(0, pre.length) !== pre) return;
      var rest = p.slice(pre.length), i = rest.indexOf('/');
      if (i < 0) { if (rest !== MF_README) names[rest] = 'file'; } else names[rest.slice(0, i)] = 'folder';
    });
    Object.keys(names).sort().forEach(function (n) { if (n.charAt(0) !== '.') waiting[pre + n] = names[n]; });
    var order = [];
    listed.forEach(function (target) {
      var i = target.indexOf('#'), path = i < 0 ? target : target.slice(0, i), rel = mfJoinPath(folder, path);
      if (rel.slice(-MF_README.length - 1) === '/' + MF_README) rel = rel.slice(0, -MF_README.length - 1);
      if (Object.prototype.hasOwnProperty.call(waiting, rel)) order.push(rel);
      else notes.push(readme + ': 아래 정의 목록의 ' + target + ' 가 없어 건너뜀');
    });
    Object.keys(waiting).forEach(function (rel) {
      if (order.indexOf(rel) < 0) { notes.push(rel + ': 아래 정의 목록에 없어 뒤에 붙임'); order.push(rel); }
    });
    order.forEach(function (rel) {
      if (d.children.some(function (c) { return c.path === rel; })) return;
      var child = waiting[rel] === 'folder' ? readFolder(rel, level + 1) : readFile(rel, level + 1);
      if (child) { child.parent = d; d.children.push(child); }
    });
    return d;
  }
  var top = readFolder('', 1);
  if (!top) throw mfStop('디렉토리 바로 아래의 README.md에서 최상위 정의를 읽지 못했습니다.');
  var defs = mfWalk(top), byPath = {};
  defs.forEach(function (d) {
    if (d.inside) return;
    var full = mfJoinPath(MF_DIR, d.path);
    byPath[full] = d;
    if (full.slice(-MF_README.length) === MF_README) byPath[mfDirname(full)] = d;
  });
  var blocks = defs.map(function (d) {
    if (d.level > 6) throw mfStop('디렉토리가 여섯 단계보다 깊어 md 파일 하나로 합치지 못합니다: ' + d.path);
    var fileDir = mfDirname(mfJoinPath(MF_DIR, d.path));
    function change(part) {
      return part.replace(mfLink(), function (all, label, target) {
        if (mfOther(target)) return all;
        var i = target.indexOf('#'), path = i < 0 ? target : target.slice(0, i), mark = i < 0 ? '' : '#', rest = i < 0 ? '' : target.slice(i + 1);
        if (!path) return all;
        var full = mfJoinPath(fileDir, path);
        if (Object.prototype.hasOwnProperty.call(byPath, full) && !rest) return '[' + label + '](#' + mfAddress(byPath[full].name) + ')';
        return '[' + label + '](' + mfRel(full, '') + mark + rest + ')';
      });
    }
    return [new Array(d.level + 1).join('#') + ' ' + d.name].concat(d.body.map(function (line) { return mfOutside(line, change); })).join('\n');
  });
  return { text: blocks.join('\n\n') + '\n', notes: notes };
}

// ---------- 파일 묶기: 줄이지 않고 그대로 담는 zip ----------
var CRC_TABLE = null;
function crc32(bytes) {
  if (!CRC_TABLE) {
    CRC_TABLE = [];
    for (var n = 0; n < 256; n++) { var c = n; for (var k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; CRC_TABLE.push(c >>> 0); }
  }
  var crc = 0xFFFFFFFF;
  for (var i = 0; i < bytes.length; i++) crc = CRC_TABLE[(crc ^ bytes[i]) & 0xFF] ^ (crc >>> 8);
  return (crc ^ 0xFFFFFFFF) >>> 0;
}
// entries: [[경로, 글]] → Uint8Array
function zipOf(entries) {
  var enc = new TextEncoder(), parts = [], central = [], offset = 0;
  function u16(n) { return [n & 255, (n >>> 8) & 255]; }
  function u32(n) { return [n & 255, (n >>> 8) & 255, (n >>> 16) & 255, (n >>> 24) & 255]; }
  entries.forEach(function (e) {
    var name = enc.encode(e[0]), data = enc.encode(e[1]), crc = crc32(data);
    // 날짜는 1980-01-01, 파일 이름은 UTF-8
    var common = [].concat(u16(20), u16(0x0800), u16(0), u16(0), u16(0x21), u32(crc), u32(data.length), u32(data.length), u16(name.length), u16(0));
    var local = new Uint8Array([0x50, 0x4B, 0x03, 0x04].concat(common));
    central.push({ head: new Uint8Array([0x50, 0x4B, 0x01, 0x02].concat(u16(20), common, u16(0), u16(0), u16(0), u32(0), u32(offset))), name: name });
    parts.push(local, name, data);
    offset += local.length + name.length + data.length;
  });
  var start = offset, size = 0;
  central.forEach(function (c) { parts.push(c.head, c.name); size += c.head.length + c.name.length; });
  parts.push(new Uint8Array([0x50, 0x4B, 0x05, 0x06].concat(u16(0), u16(0), u16(entries.length), u16(entries.length), u32(size), u32(start), u16(0))));
  var total = 0; parts.forEach(function (p) { total += p.length; });
  var out = new Uint8Array(total), at = 0;
  parts.forEach(function (p) { out.set(p, at); at += p.length; });
  return out;
}
// ---------- 프로젝트 파일 보기: 압축 파일 풀기, 프로젝트 파일 목록, 프로젝트 파일 본문, 파일 링크 ----------
var PV = { files: null, order: [], cur: '', closed: {} };
var PV_KEY = CONF ? 'project-files:' + CF.pageId : 'project-files';
var PV_ONLY = '프로젝트 모양 파일은 이 화면에서 읽기만 가능합니다.';

// 압축 파일 풀기: zip 파일의 바이트 → [[경로, Uint8Array]]. want(경로)가 참인 파일만 꺼낸다
async function unzip(buf, want) {
  var b = new Uint8Array(buf), v = new DataView(b.buffer, b.byteOffset, b.byteLength), dec = new TextDecoder('utf-8');
  function stop(msg) { var e = new Error(msg); e.zip = msg; return e; }
  var SHAPE = 'zip 파일의 모양이 아닙니다.', METHOD = '풀지 못하는 방식으로 담은 파일이 있습니다.';
  var end = -1;
  for (var i = b.length - 22; i >= 0 && i >= b.length - 65557; i--) if (v.getUint32(i, true) === 0x06054b50) { end = i; break; }
  if (end < 0) throw stop(SHAPE);
  var count = v.getUint16(end + 10, true), at = v.getUint32(end + 16, true), out = [];
  if (at === 0xFFFFFFFF || count === 0xFFFF) throw stop(METHOD);
  for (var n = 0; n < count; n++) {
    if (at + 46 > b.length || v.getUint32(at, true) !== 0x02014b50) throw stop(SHAPE);
    var flags = v.getUint16(at + 8, true), method = v.getUint16(at + 10, true), size = v.getUint32(at + 20, true);
    var nameLen = v.getUint16(at + 28, true), extraLen = v.getUint16(at + 30, true), noteLen = v.getUint16(at + 32, true), local = v.getUint32(at + 42, true);
    var name = dec.decode(b.subarray(at + 46, at + 46 + nameLen));
    at += 46 + nameLen + extraLen + noteLen;
    if (name.charAt(name.length - 1) === '/' || !want(name)) continue;
    if (flags & 1 || (method !== 0 && method !== 8)) throw stop(METHOD);
    if (local + 30 > b.length || v.getUint32(local, true) !== 0x04034b50) throw stop(SHAPE);
    var start = local + 30 + v.getUint16(local + 26, true) + v.getUint16(local + 28, true), data = b.subarray(start, start + size);
    if (method === 8) {
      if (typeof DecompressionStream !== 'function') throw stop('이 브라우저는 줄인 파일을 풀지 못합니다.');
      try { data = new Uint8Array(await new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer()); }
      catch (e) { throw stop(SHAPE); }
    }
    out.push([name, data]);
  }
  return out;
}
// 글로 된 바이트인지 보고 읽는다. 글이 아니면 null
function bytesText(buf) {
  for (var i = 0, n = Math.min(buf.length, 65536); i < n; i++) if (buf[i] === 0) return null;
  try { return new TextDecoder('utf-8', { fatal: true }).decode(buf).replace(/^\uFEFF/, ''); } catch (e) { return null; }
}
function pvIsMd(path) { return /\.md$/i.test(path); }

async function pvOpenZip(file) {
  if (U.busy) return;
  var entries;
  try { entries = await unzip(await file.arrayBuffer(), pvIsMd); }
  catch (e) { showErr('zip 파일을 읽지 못했습니다. ' + (e && e.zip ? e.zip : 'zip 파일의 모양이 아닙니다.')); return; }
  var files = {};
  entries.forEach(function (e) { var t = bytesText(e[1]); if (t != null) files[e[0]] = t; });
  pvTake(files, file.name);
}
function pvPickZip() { if (!U.busy) pickFiles(false, function (fs) { pvOpenZip(fs[0]); }); }
function pvPickFolder() {
  if (U.busy) return;
  var inp = el('input', { type: 'file', style: 'display:none', webkitdirectory: true, 'data-k': 'pvdir' });
  inp.addEventListener('change', async function () {
    var fs = Array.prototype.slice.call(inp.files || []), files = {}, name = '';
    BOX.removeChild(inp);
    for (var i = 0; i < fs.length; i++) {
      var path = fs[i].webkitRelativePath || fs[i].name;
      if (!name) name = path.split('/')[0];
      if (!pvIsMd(path)) continue;
      var t = await readTextFile(fs[i]);
      if (t != null) files[path] = t;
    }
    pvTake(files, name || '폴더');
  });
  inp.addEventListener('cancel', function () { if (inp.parentNode) BOX.removeChild(inp); });
  BOX.appendChild(inp); inp.click();
}

// 받은 파일 { 경로: 글 }을 정의 모양 디렉토리이면 정의 트리로 가져오고, 아니면 프로젝트 모양 파일로 연다
function pvTake(raw, name) {
  var files = {}, paths = [];
  Object.keys(raw).forEach(function (p) { var q = mfNorm(p.replace(/\\/g, '/')).join('/'); if (q && pvIsMd(q)) { files[q] = raw[p]; paths.push(q); } });
  if (!paths.length) { showErr('md 파일이 없습니다.'); return; }
  paths.sort();
  // md 파일이 모두 든 가장 깊은 디렉토리
  var root = mfDirname(paths[0]).split('/').filter(Boolean);
  paths.forEach(function (p) { var d = mfDirname(p).split('/').filter(Boolean), i = 0; while (i < root.length && i < d.length && root[i] === d[i]) i++; root = root.slice(0, i); });
  var pre = root.length ? root.join('/') + '/' : '', readme = pre + MF_README;
  if (Object.prototype.hasOwnProperty.call(files, readme)) {
    var lines = files[readme].replace(/\r\n/g, '\n').split('\n').filter(function (l) { return l.trim(); });
    if (paths.length === 1 || (lines.length && MF_ITEM.test(lines[lines.length - 1]))) {
      var rel = {}, r;
      paths.forEach(function (p) { rel[p.slice(pre.length)] = files[p]; });
      try { r = mfMerge(rel); } catch (e) { showErr('여러 파일 정의 트리를 읽지 못했습니다. ' + (e && e.mf ? e.mf : '')); return; }
      if (r.notes.length) showNote('여러 파일을 읽으며 알릴 일 ' + r.notes.length + '가지\n' + r.notes.join('\n'));
      importTreeText(r.text, name);
      return;
    }
  }
  PV.files = files; PV.order = paths; PV.closed = {};
  PV.cur = paths.slice().sort(function (a, b) { var x = a.split('/').length, y = b.split('/').length; return x - y || (a < b ? -1 : a > b ? 1 : 0); })[0];
  pvKeep();
  U.tab = 'files';
  if (U.narrow) U.npane = 'center';
  showNote('프로젝트 모양 파일 ' + paths.length + '개를 열었습니다. 이 화면에서는 읽기만 가능합니다.');
  renderAll();
  if (E.pfile) E.pfile.scrollTop = 0;
}
function pvKeep() { idbSet(PV_KEY, PV.files ? { files: PV.files, cur: PV.cur } : null); }
function pvClose() {
  PV.files = null; PV.order = []; PV.cur = ''; PV.closed = {};
  pvKeep();
  if (U.tab === 'files') U.tab = 'tree';
  renderAll();
}
function pvInit() {
  idbGet(PV_KEY).then(function (v) {
    if (PV.files || !v || !v.files || typeof v.files !== 'object') return;
    var paths = Object.keys(v.files).filter(function (p) { return typeof v.files[p] === 'string'; }).sort();
    if (!paths.length) return;
    PV.files = v.files; PV.order = paths; PV.cur = paths.indexOf(v.cur) >= 0 ? v.cur : paths[0];
    renderAll();
  });
}
function pvHas(p) { return !!PV.files && Object.prototype.hasOwnProperty.call(PV.files, p); }

// 파일 링크로 가거나 목록에서 고른 파일을 본문에 보인다. hash는 제목 주소
function pvShow(path, hash) {
  if (!pvHas(path)) return;
  var same = PV.cur === path;
  PV.cur = path;
  var parts = path.split('/');
  for (var i = 1; i < parts.length; i++) delete PV.closed[parts.slice(0, i).join('/')];
  pvKeep();
  U.tab = 'files';
  if (U.narrow) U.npane = 'center';
  renderAll();
  var to = null;
  if (hash) {
    var want = hash;
    try { want = decodeURIComponent(hash); } catch (e) {}
    want = want.toLowerCase();
    Array.prototype.forEach.call(E.pfile.querySelectorAll('[data-slug]'), function (h) { if (!to && h.getAttribute('data-slug') === want) to = h; });
  }
  if (to) E.pfile.scrollTop = Math.max(0, to.offsetTop - 10);
  else if (!same || !hash) E.pfile.scrollTop = 0;
  var row = E.list.querySelector('.qb-row.qb-cur');
  if (row && row.scrollIntoView) row.scrollIntoView({ block: 'nearest' });
}

// ---------- 프로젝트 파일 목록 ----------
// 보이는 줄 [{dir, path, name, depth, shut}]: 한 디렉토리 안에서 파일 먼저, 디렉토리 다음, 이름의 차례
function pvRows() {
  var top = { dirs: {}, files: [] }, rows = [];
  PV.order.forEach(function (p) {
    var parts = p.split('/'), node = top;
    parts.slice(0, -1).forEach(function (d) { node = node.dirs[d] || (node.dirs[d] = { dirs: {}, files: [] }); });
    node.files.push(p);
  });
  (function walk(node, pre, depth) {
    node.files.slice().sort().forEach(function (p) { rows.push({ dir: false, path: p, name: p.slice(pre.length), depth: depth }); });
    Object.keys(node.dirs).sort().forEach(function (d) {
      var path = pre + d, shut = !!PV.closed[path];
      rows.push({ dir: true, path: path, name: d, depth: depth, shut: shut });
      if (!shut) walk(node.dirs[d], path + '/', depth + 1);
    });
  })(top, '', 0);
  return rows;
}
function pvToggle(path) {
  if (PV.closed[path]) delete PV.closed[path]; else PV.closed[path] = 1;
  var a = doc.activeElement, key = a && a.getAttribute && a.getAttribute('data-k');
  renderLeft();
  if (key) { var r = E.list.querySelector('[data-k="' + key + '"]'); if (r) { var z = E.list.querySelector('.qb-row[tabindex="0"]'); if (z) z.setAttribute('tabindex', '-1'); r.setAttribute('tabindex', '0'); r.focus(); } }
}
function pvRenderList() {
  E.list.setAttribute('aria-label', '프로젝트 파일 목록');
  E.listhead.appendChild(el('span', { cls: 'qb-hd', text: '프로젝트 파일' }));
  E.listhead.appendChild(el('span', { cls: 'qb-count', text: '파일 ' + PV.order.length }));
  E.listhead.appendChild(B('모두 열기', function () { PV.closed = {}; renderLeft(); }, { k: 'openall' }));
  E.listhead.appendChild(B('모두 닫기', function () {
    PV.order.forEach(function (p) { var parts = p.split('/'); for (var i = 1; i < parts.length; i++) PV.closed[parts.slice(0, i).join('/')] = 1; });
    renderLeft();
  }, { k: 'closeall' }));
  pvRows().forEach(function (r, i) {
    var cur = !r.dir && r.path === PV.cur;
    var row = el('div', { cls: 'qb-row' + (cur ? ' qb-cur' : '') + (r.dir ? ' qb-dir' : ''), role: 'treeitem', tabindex: cur ? '0' : '-1', 'data-k': 'pf-' + r.path, 'aria-level': String(r.depth + 1), 'aria-expanded': r.dir ? String(!r.shut) : null, 'aria-selected': String(cur), title: r.path,
      style: 'padding-left:' + (4 + r.depth * (U.narrow ? 10 : 14)) + 'px' });
    if (r.dir) row.appendChild(el('span', { cls: 'qb-tri', 'aria-hidden': 'true', text: r.shut ? '▶' : '▼' }));
    else row.appendChild(el('span', { cls: 'qb-notri' }));
    row.appendChild(el('span', { cls: 'qb-rowname', text: r.name }));
    function act() { if (r.dir) pvToggle(r.path); else pvShow(r.path); }
    row.addEventListener('click', act);
    row.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight' && r.dir && r.shut) { e.preventDefault(); pvToggle(r.path); }
      else if (e.key === 'ArrowLeft' && r.dir && !r.shut) { e.preventDefault(); pvToggle(r.path); }
      else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); act(); }
      else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        var rows = E.list.querySelectorAll('.qb-row'), at = Array.prototype.indexOf.call(rows, row), nx = rows[at + (e.key === 'ArrowDown' ? 1 : -1)];
        if (nx) { e.preventDefault(); row.setAttribute('tabindex', '-1'); nx.setAttribute('tabindex', '0'); nx.focus(); }
      }
    });
    E.list.appendChild(row);
  });
  if (E.list.firstChild && !E.list.querySelector('.qb-row[tabindex="0"]')) E.list.firstChild.setAttribute('tabindex', '0');
}

// ---------- 프로젝트 파일 본문 ----------
// 제목 주소: GitHub가 제목에 붙이는 주소
function pvSlug(text) {
  var s = text.trim().toLowerCase();
  try { s = s.replace(new RegExp('[^\\p{L}\\p{M}\\p{N}\\p{Pc} -]', 'gu'), ''); } catch (e) { s = s.replace(/[^\w\u00A0-\uFFFF -]/g, ''); }
  return s.replace(/ /g, '-');
}
var PV_INLINE = /(`+)([\s\S]*?[^`])\1(?!`)|(!?)\[((?:[^\[\]]|\[[^\[\]]*\])*)\]\(([^()\s]*(?:\([^()\s]*\)[^()\s]*)*)\)|\*\*([^*\n]+)\*\*/g;
// 줄 안의 글을 그린다. 돌려주는 값은 꾸밈을 뺀 글
function pvInline(node, text, noLink) {
  var re = new RegExp(PV_INLINE.source, 'g'), last = 0, m, plainText = '';
  function put(s) { if (s) { node.appendChild(doc.createTextNode(s)); plainText += s; } }
  while ((m = re.exec(text))) {
    put(text.slice(last, m.index)); last = m.index + m[0].length;
    if (m[1]) { var c = m[2].replace(/^ (.*) $/, '$1'); node.appendChild(el('code', { cls: 'qb-code', text: c })); plainText += c; continue; }
    if (m[6] != null) { var bd = el('b'); plainText += pvInline(bd, m[6], noLink); node.appendChild(bd); continue; }
    if (m[3] || noLink) { var sp = el('span'); plainText += pvInline(sp, m[4], true); node.appendChild(sp); continue; }
    plainText += pvLink(node, m[4], m[5], m[0]);
  }
  put(text.slice(last));
  return plainText;
}
// 파일 링크
function pvLink(node, word, href, raw) {
  var a;
  if (/^https?:\/\//i.test(href)) {
    a = el('a', { cls: 'qb-link', href: href, target: '_blank', rel: 'noopener noreferrer' });
    var w = pvInline(a, word, true); node.appendChild(a); return w;
  }
  if (MF_SCHEME.test(href) || !href) { node.appendChild(doc.createTextNode(raw)); return raw; }
  var i = href.indexOf('#'), path = i < 0 ? href : href.slice(0, i), hash = i < 0 ? '' : href.slice(i + 1), target = PV.cur;
  if (path) {
    try { path = decodeURIComponent(path); } catch (e) {}
    target = path.charAt(0) === '/' ? mfNorm(path).join('/') : mfJoinPath(mfDirname(PV.cur), path);
    if (!pvHas(target) && pvHas(target + '/' + MF_README)) target = target + '/' + MF_README;
  }
  if (pvHas(target)) {
    a = el('span', { cls: 'qb-link', role: 'link', tabindex: '0', title: path ? target : null });
    a.addEventListener('click', function (e) { e.stopPropagation(); pvShow(target, hash); });
    a.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); pvShow(target, hash); } });
  } else a = el('span', { cls: 'qb-dead', title: '이 링크가 가리키는 파일이 받은 파일에 없습니다' });
  var out = pvInline(a, word, true); node.appendChild(a); return out;
}
// 표의 한 줄을 칸으로 나눈다. 백틱 사이와 \| 는 나누지 않는다
function pvCells(line) {
  var s = line.trim(), cells = [], cur = '', tick = false;
  if (s.charAt(0) === '|') s = s.slice(1);
  for (var i = 0; i < s.length; i++) {
    var ch = s.charAt(i);
    if (ch === '\\' && s.charAt(i + 1) === '|') { cur += '|'; i++; continue; }
    if (ch === '`') tick = !tick;
    if (ch === '|' && !tick) { cells.push(cur.trim()); cur = ''; continue; }
    cur += ch;
  }
  if (cur.trim()) cells.push(cur.trim());
  return cells;
}
var PV_FENCE = /^(\s*)(`{3,}|~{3,})(.*)$/, PV_LI = /^(\s*)([-*+]|\d+[.)])\s+(.*)$/, PV_SEP = /^\s*\|?\s*:?-+:?\s*(\|\s*:?-+:?\s*)*\|?\s*$/;
function pvRenderDoc(box, text) {
  var lines = text.replace(/\r\n/g, '\n').split('\n'), i = 0, seen = {}, para = null, item = null, stack = [];
  function flush() { para = null; item = null; }
  function width(ws) { return ws.replace(/\t/g, '    ').length; }
  while (i < lines.length) {
    var line = lines[i], m;
    if ((m = PV_FENCE.exec(line))) {
      var code = [], mark = m[2], pad = width(m[1]);
      i++;
      while (i < lines.length && !(lines[i].trim().indexOf(mark) === 0 && !lines[i].trim().slice(mark.length).trim())) { code.push(lines[i].slice(Math.min(pad, lines[i].length - lines[i].replace(/^\s+/, '').length))); i++; }
      i++;
      var depth = 0; if (pad) stack.forEach(function (w) { if (w < pad) depth++; });
      box.appendChild(el('div', { cls: 'qb-pre qb-fence', tabindex: '0', style: depth ? 'margin-left:' + depth * 18 + 'px' : null, text: code.join('\n') }));
      flush(); continue;
    }
    if (!line.trim()) { flush(); i++; continue; }
    if ((m = HEAD_RE.exec(line))) {
      var level = m[1].length, h = el('div', { cls: 'qb-h qb-h' + level, role: 'heading', 'aria-level': String(level) });
      var slug = pvSlug(pvInline(h, m[2].replace(/\s+#+$/, '')));
      if (Object.prototype.hasOwnProperty.call(seen, slug)) { seen[slug]++; slug = slug + '-' + seen[slug]; } else seen[slug] = 0;
      h.setAttribute('data-slug', slug);
      box.appendChild(h); flush(); stack = []; i++; continue;
    }
    if (line.trim().charAt(0) === '|' && i + 1 < lines.length && PV_SEP.test(lines[i + 1]) && lines[i + 1].indexOf('-') >= 0) {
      var table = el('table', { cls: 'qb-table' }), head = el('tr'), n = 0;
      pvCells(line).forEach(function (c) { var th = el('th'); pvInline(th, c); head.appendChild(th); n++; });
      table.appendChild(el('thead', null, head));
      var tb = el('tbody');
      i += 2;
      while (i < lines.length && lines[i].trim().charAt(0) === '|') {
        var tr = el('tr'), cells = pvCells(lines[i]);
        for (var k = 0; k < Math.max(n, cells.length); k++) { var td = el('td'); pvInline(td, cells[k] || ''); tr.appendChild(td); }
        tb.appendChild(tr); i++;
      }
      table.appendChild(tb);
      box.appendChild(el('div', { cls: 'qb-tablebox', tabindex: '0' }, table));
      flush(); continue;
    }
    if (/^\s*([-*_])(\s*\1){2,}\s*$/.test(line)) { box.appendChild(el('hr', { cls: 'qb-hr' })); flush(); i++; continue; }
    if ((m = PV_LI.exec(line))) {
      var w0 = width(m[1]);
      while (stack.length && stack[stack.length - 1] >= w0) stack.pop();
      var d = stack.length; stack.push(w0);
      var num = /^\d/.test(m[2]);
      item = el('div', { cls: 'qb-li' + (num ? ' qb-num-li' : ''), role: 'listitem', style: 'margin-left:' + d * 18 + 'px' });
      if (num) item.appendChild(el('span', { cls: 'qb-limark', text: m[2].replace(')', '.') }));
      var bodyNode = el('span', { cls: 'qb-libody' });
      pvInline(bodyNode, m[3]);
      item.appendChild(bodyNode); item.body = bodyNode;
      box.appendChild(item); para = null; i++; continue;
    }
    if (/^\s*>/.test(line)) {
      var q = el('div', { cls: 'qb-quote' }); pvInline(q, line.replace(/^\s*>\s?/, ''));
      box.appendChild(q); flush(); i++; continue;
    }
    // 그 밖의 줄: 목록 아래에 들여 쓴 줄은 그 목록에 잇고, 아니면 문단
    if (item && /^\s+\S/.test(line)) { item.body.appendChild(doc.createTextNode(' ')); pvInline(item.body, line.trim()); i++; continue; }
    if (!para) { para = el('div', { cls: 'qb-p' }); box.appendChild(para); item = null; stack = []; }
    else para.appendChild(doc.createTextNode(' '));
    pvInline(para, line.trim());
    i++;
  }
}
function pvRenderFile() {
  var top = E.pfile.scrollTop;
  clear(E.pfile);
  if (!PV.files) return;
  E.pfile.appendChild(el('div', { cls: 'qb-pfhead' }, el('span', { cls: 'qb-pfonly', text: PV_ONLY }), B('프로젝트 파일 닫기', pvClose, { k: 'pfclose', title: '받은 프로젝트 파일을 화면과 브라우저 보관에서 지웁니다' })));
  E.pfile.appendChild(el('div', { cls: 'qb-pfpath', text: PV.cur }));
  var box = el('div', { cls: 'qb-pfdoc' });
  pvRenderDoc(box, PV.files[PV.cur] || '');
  E.pfile.appendChild(box);
  E.pfile.scrollTop = top;
}
// ---------- 파일 내보내기와 가져오기, 정의 트리 저장 (폴더 저장, 하위 페이지 저장) ----------
var FS = { can: false, dir: null, stored: null, list: [] };
var ERR_DIR = '폴더에서 읽거나 쓰지 못했습니다. 폴더를 다시 열어 주세요.';

// 파일을 사용자에게 전달
async function deliver(filename, data) {
  if (CL.inside || CL.downloads) {
    var d = CL.downloads;
    if (CL.inside && !d && CL.dlReady) d = await CL.dlReady;
    if (!d || typeof d.save !== 'function') { showErr('이 화면에서는 파일을 내려받을 수 없습니다. 내용을 복사해 쓰세요.'); return; }
    var code = '';
    try { var r = await d.save({ filename: filename, data: data }); if (r && typeof r === 'object') code = r.code || r.error || (r.ok === false ? 'failed' : ''); }
    catch (e) { code = (e && (e.code || e.name)) || 'failed'; }
    if (!code || code === 'declined') return;
    if (code === 'rejected_extension') showErr('Claude 화면에서는 이 파일 이름(' + filename + ')으로 내려받을 수 없습니다. 내용을 복사해 쓰세요.');
    else showErr('파일을 내려받지 못했습니다. 잠시 뒤 다시 눌러 주세요.');
    return;
  }
  var url = URL.createObjectURL(new Blob([data], { type: typeof data === 'string' ? 'text/plain;charset=utf-8' : 'application/zip' }));
  var a = el('a', { href: url, download: filename, style: 'display:none' });
  BOX.appendChild(a); a.click();
  setTimeout(function () { BOX.removeChild(a); URL.revokeObjectURL(url); }, 500);
}
function exportTree() { if (W.defs.length) deliver('정의_트리.md', treeText(W.defs)); }
// 여러 파일 내보내기: 정의 트리 나누기로 나눈 파일을 정의_트리.zip 하나에 묶는다
function exportMany() {
  if (!W.defs.length || CL.inside) return;
  var files;
  try { files = mfSplit(treeText(W.defs)); } catch (e) { showErr('여러 파일로 나누지 못했습니다. ' + (e && e.mf ? e.mf : '')); return; }
  deliver('정의_트리.zip', zipOf(Object.keys(files).sort().map(function (p) { return [MF_DIR + '/' + p, files[p]]; })));
}
function exportWork() { deliver('문답_빌더_작업.json', JSON.stringify(workFile(), null, 2) + '\n'); }

// 글로 된 파일인지 보고 읽는다. 글이 아니면 null.
async function readTextFile(file) {
  var buf = new Uint8Array(await file.arrayBuffer()), i, n = Math.min(buf.length, 65536);
  for (i = 0; i < n; i++) if (buf[i] === 0) return null;
  try { return new TextDecoder('utf-8', { fatal: true }).decode(buf).replace(/^\uFEFF/, ''); } catch (e) { return null; }
}
function pickFiles(multiple, fn) {
  var inp = el('input', { type: 'file', style: 'display:none', multiple: multiple ? true : null });
  inp.addEventListener('change', function () { var fs = Array.prototype.slice.call(inp.files || []); BOX.removeChild(inp); if (fs.length) fn(fs); });
  inp.addEventListener('cancel', function () { if (inp.parentNode) BOX.removeChild(inp); });
  BOX.appendChild(inp); inp.click();
}
// 가져오기: as는 'tree'(정의 트리 파일 또는 작업 파일) 또는 'out'(빌드 산출물 파일)
function importPick(as) {
  if (U.busy) return;
  pickFiles(false, function (files) { importFile(files[0], as); });
}
async function importFile(file, as) {
  if (U.busy) return;
  if (/\.zip$/i.test(file.name)) { pvOpenZip(file); return; }
  var text = await readTextFile(file), name = file.name;
  if (text == null) { showErr('글로 된 파일만 받습니다. ' + name + '은 넣지 않았습니다.'); return; }
  if (as === 'out') {
    var at = -1; W.outs.forEach(function (o, i) { if (o[0] === name) at = i; });
    if (at >= 0) W.outs[at][1] = text; else W.outs.push([name, text]);
    addUserTurn('빌드 산출물 파일 「' + name + '」을 가져왔습니다.');
    U.tab = 'outs';
    changed(false); renderAll(); return;
  }
  if (/\.json$/i.test(name)) {
    var o = null; try { o = JSON.parse(text); } catch (e) { o = null; }
    if (!o || !Array.isArray(o.turns) || !Array.isArray(o.defs)) { showErr('문답 빌더가 내보낸 작업 파일이 아닙니다.'); return; }
    cancelEdit(); pushUndo('가져오기');
    var w = readWork(o, emptyWork());
    W.turns = w.turns; W.defs = w.defs; W.mats = w.mats; W.cands = w.cands; W.outs = w.outs;
    U.log = W.turns.map(function (t) { return { k: 'turn', t: t }; });
    U.sel = null; U.selSent = -1; U.recent = {};
    showNote('작업 파일 ' + name + '을 가져왔습니다.');
    changed(); renderAll(); return;
  }
  importTreeText(text, name);
}
// 정의 트리 글을 가져와 정의 트리를 바꾼다
function importTreeText(text, name) {
  var defs = parseTree(text);
  if (!defs.length) { showErr('정의 이름 줄(# 으로 시작하는 줄)이 없는 파일입니다.'); return; }
  cancelEdit(); pushUndo('가져오기');
  W.defs = defs; W.cands = [];
  U.sel = null; U.selSent = -1; U.recent = {};
  U.tab = 'tree';
  addUserTurn('정의 트리를 파일 「' + name + '」에서 가져왔습니다.');
  changed(); renderAll();
}
function addUserTurn(text) {
  W.turns.push({ who: 'user', text: text });
  U.log.push({ k: 'turn', t: W.turns[W.turns.length - 1] });
}

// 저장 목록이 열렸는지
function listOpen() { return CONF ? !!CF.pageId : !!FS.dir; }
function saveKind() { return CONF ? '하위 페이지' : '하위 폴더'; }
function replaceWork(w, unit) {
  cancelEdit();
  W.turns = w.turns; W.defs = w.defs; W.mats = w.mats; W.cands = w.cands; W.outs = w.outs;
  U.log = W.turns.map(function (t) { return { k: 'turn', t: t }; });
  U.undo = []; U.sel = null; U.selSent = -1; U.recent = {}; U.closed = {};
  U.unit = unit; U.dirty = false; U.last = null;
  afterTree(); saveWork();
}
function newTree() {
  if (U.busy || U.io) return;
  replaceWork(emptyWork(), null);
  U.tab = 'tree';
  renderAll();
}
async function openUnit(item) {
  if (U.busy || U.io) return;
  U.io = true; renderLeft();
  try {
    if (CONF) await cfOpen(item); else await dirOpen(item);
    showNote(saveKind() + ' ' + U.unit.name + '을 열었습니다.');
  } catch (e) { showErr(e && e.qb ? e.qb : (CONF ? 'Confluence에 닿지 못했습니다.' : ERR_DIR)); }
  U.io = false; renderAll();
}
async function saveUnit() {
  if (U.busy || U.io || !W.defs.length || !saveFeature()) return;
  // 폴더 저장에서 폴더를 열지 않았으면 폴더를 고르는 창을 먼저 띄우고, 고르면 이어서 저장한다
  if (!listOpen()) { if (CONF) return; await dirPick(!!FS.stored); if (!listOpen() || U.busy || U.io || !W.defs.length) return; }
  cancelEdit();
  var go = !!U.armed.savedel, files = null;
  disarm('savedel');
  U.io = true; U.saving = true; renderLeft();
  try {
    if (!CONF) {
      // 여러 파일 저장: 나누지 못하면 저장하지 않고, 없앨 파일이 있으면 한 번 더 누르게 한다
      {
        try { files = mfSplit(treeText(W.defs)); }
        catch (e0) { showErr('여러 파일로 나누지 못했습니다. ' + (e0 && e0.mf ? e0.mf : '')); U.io = false; U.saving = false; renderAll(); return; }
      }
      var stale = await dirStale(files);
      if (stale.length && !go) {
        U.staleN = stale.length;
        showNote('정의 트리에 없는 파일 ' + stale.length + '개를 지우고 저장합니다.\n' + stale.join('\n'));
        U.io = false; U.saving = false;
        arm('savedel', function () {}); ARM_NOW = false;
        return;
      }
    }
    if (CONF) await cfSave(); else await dirSave(files);
    U.dirty = false; saveWork();
    showNote(saveKind() + ' ' + U.unit.name + '에 저장했습니다.');
  } catch (e) { showErr(e && e.qb ? e.qb : (CONF ? 'Confluence에 닿지 못했습니다.' : ERR_DIR)); }
  U.io = false; U.saving = false; renderAll();
}

// ---------- 폴더 저장 ----------
function safeName(s) {
  var t = String(s).replace(/[\\\/:*?"<>|]/g, ' ').trim().replace(/ /g, '_');
  return t || '정의_트리';
}
async function dirInit() {
  FS.can = !CONF && !CL.inside && typeof window.showDirectoryPicker === 'function';
  if (!FS.can) return;
  var h = await idbGet('folder');
  if (h && h.kind === 'directory') { FS.stored = h; renderLeft(); }
}
async function dirPick(again) {
  if (U.busy || U.io) return;
  var h;
  try {
    if (again && FS.stored) {
      h = FS.stored;
      var p = await h.requestPermission({ mode: 'readwrite' });
      if (p !== 'granted') return;
    } else {
      h = await window.showDirectoryPicker({ mode: 'readwrite' });
      if (FS.dir && U.unit) { U.unit = null; saveWork(); }
    }
  } catch (e) {
    if (e && e.name === 'AbortError') return;
    showErr('폴더를 열지 못했습니다.'); renderAll(); return;
  }
  FS.dir = h; FS.stored = h;
  idbSet('folder', h);
  await dirList();
  renderAll();
}
async function dirList() {
  var names = [];
  try {
    for await (var ent of FS.dir.values()) {
      if (ent.kind !== 'directory') continue;
      if (await dirShape(ent)) names.push(ent.name);
    }
  } catch (e2) { showErr(ERR_DIR); }
  names.sort(function (a, b) { return a < b ? -1 : a > b ? 1 : 0; });
  FS.list = names.map(function (n) { return { id: n, name: n }; });
}
// 하위 폴더에 든 정의 트리의 모양: 'one'(정의_트리.md), 'many'(정의_트리/README.md), ''(없음)
async function dirShape(sub) {
  try { await sub.getFileHandle('정의_트리.md'); return 'one'; } catch (e) {}
  try { await (await sub.getDirectoryHandle(MF_DIR)).getFileHandle(MF_README); return 'many'; } catch (e2) {}
  return '';
}
// 정의_트리 디렉토리의 md 파일을 { 경로: 글 }로 읽는다. 글을 읽지 않으려면 names만 받는다
async function dirMdFiles(dir, withText) {
  var out = {};
  async function walk(d, pre) {
    var ents = [];
    for await (var ent of d.values()) ents.push(ent);
    for (var i = 0; i < ents.length; i++) {
      var e = ents[i];
      if (e.name.charAt(0) === '.') continue;
      if (e.kind === 'directory') await walk(e, pre + e.name + '/');
      else if (/\.md$/i.test(e.name)) out[pre + e.name] = withText ? (await (await e.getFile()).text()) : '';
    }
  }
  await walk(dir, '');
  return out;
}
// 저장할 때 없앨 파일: 하위 폴더에서 본 경로의 목록
async function dirStale(files) {
  var out = [];
  if (!U.unit || !U.unit.name) return out;
  try {
    var sub = await FS.dir.getDirectoryHandle(U.unit.name), was = !!U.unit.many, md = null;
    try { md = await dirMdFiles(await sub.getDirectoryHandle(MF_DIR), false); } catch (e) {}
    {
      if (!was) { try { await sub.getFileHandle('정의_트리.md'); out.push('정의_트리.md'); } catch (e2) {} }
      if (md) Object.keys(md).sort().forEach(function (p) { if (!Object.prototype.hasOwnProperty.call(files, p)) out.push(MF_DIR + '/' + p); });
    }
  } catch (e3) {}
  return out;
}
// 하위 폴더에서 본 경로의 파일을 지우고, 비게 된 디렉토리를 지운다
async function dirRemove(sub, paths) {
  for (var i = 0; i < paths.length; i++) {
    var parts = paths[i].split('/'), chain = [sub];
    try {
      for (var j = 0; j < parts.length - 1; j++) chain.push(await chain[j].getDirectoryHandle(parts[j]));
      await chain[chain.length - 1].removeEntry(parts[parts.length - 1]);
      for (var k = chain.length - 1; k > 0; k--) {
        var empty = true;
        for await (var ent of chain[k].values()) { empty = false; break; }
        if (!empty) break;
        await chain[k - 1].removeEntry(parts[k - 1]);
      }
    } catch (e) {}
  }
}
async function writePath(dir, path, text) {
  var parts = path.split('/'), d = dir;
  for (var i = 0; i < parts.length - 1; i++) d = await d.getDirectoryHandle(parts[i], { create: true });
  await writeFile(d, parts[parts.length - 1], text);
}
async function fileText(dir, name) { var f = await (await dir.getFileHandle(name)).getFile(); return (await f.text()).replace(/^\uFEFF/, ''); }
async function writeFile(dir, name, text) {
  var w = await (await dir.getFileHandle(name, { create: true })).createWritable();
  await w.write(text); await w.close();
}
async function dirOpen(item) {
  try {
    var sub = await FS.dir.getDirectoryHandle(item.name);
    var w = emptyWork();
    try { readWork(JSON.parse(await fileText(sub, '문답_빌더_작업.json')), w); } catch (e) {}
    var many = (await dirShape(sub)) === 'many', notes = [];
    if (many) {
      var r;
      try { r = mfMerge(await dirMdFiles(await sub.getDirectoryHandle(MF_DIR), true)); }
      catch (em) { throw fail('여러 파일 정의 트리를 읽지 못했습니다. ' + (em && em.mf ? em.mf : '')); }
      w.defs = parseTree(r.text); notes = r.notes;
    } else w.defs = parseTree(await fileText(sub, '정의_트리.md'));
    w.outs = [];
    var files = [];
    try {
      var od = await sub.getDirectoryHandle('빌드_산출물');
      for await (var ent of od.values()) if (ent.kind === 'file') files.push(ent.name);
      files.sort();
      for (var i = 0; i < files.length; i++) w.outs.push([files[i], await fileText(od, files[i])]);
    } catch (e2) {}
    replaceWork(w, { name: item.name, files: files, many: many });
    if (notes.length) showNote('여러 파일을 읽으며 알릴 일 ' + notes.length + '가지\n' + notes.join('\n'));
  } catch (e3) { throw e3 && e3.qb ? e3 : fail(ERR_DIR); }
}
async function dirSave(mfFiles) {
  try {
    var name = U.unit ? U.unit.name : '';
    var stale = await dirStale(mfFiles);
    if (!name) {
      var base = safeName(rootName()), n = 1, taken = {};
      for await (var ent of FS.dir.values()) taken[ent.name] = 1;
      name = base;
      while (taken[name]) name = base + '_' + (++n);
    }
    var sub = await FS.dir.getDirectoryHandle(name, { create: true });
    if (stale.length) await dirRemove(sub, stale);
    if (mfFiles) { var mdir = await sub.getDirectoryHandle(MF_DIR, { create: true }), mps = Object.keys(mfFiles).sort(); for (var q = 0; q < mps.length; q++) await writePath(mdir, mps[q], mfFiles[mps[q]]); }
    else await writeFile(sub, '정의_트리.md', treeText(W.defs));
    await writeFile(sub, '문답_빌더_작업.json', JSON.stringify(workFile(['defs', 'outs']), null, 2) + '\n');
    var old = (U.unit && U.unit.files) || [], files = [];
    if (W.outs.length || old.length) {
      var od = await sub.getDirectoryHandle('빌드_산출물', { create: true });
      for (var i = 0; i < W.outs.length; i++) { var fn = safeName(W.outs[i][0]); files.push(fn); await writeFile(od, fn, W.outs[i][1]); }
      for (var j = 0; j < old.length; j++) if (files.indexOf(old[j]) < 0) { try { await od.removeEntry(old[j]); } catch (e) {} }
    }
    U.unit = { name: name, files: files, many: !!mfFiles };
    await dirList();
  } catch (e2) { throw fail(ERR_DIR); }
}
// 사용자가 연 폴더의 밖으로 나가는 경로는 받지 않는다
async function dirWalk(path, wantFile) {
  var parts = String(path || '').replace(/\\/g, '/').split('/').filter(function (p) { return p && p !== '.'; });
  if (parts.indexOf('..') >= 0) return null;
  var d = FS.dir, i;
  try {
    for (i = 0; i < parts.length - (wantFile ? 1 : 0); i++) d = await d.getDirectoryHandle(parts[i]);
    if (wantFile) return parts.length ? await d.getFileHandle(parts[parts.length - 1]) : null;
    return d;
  } catch (e) { return null; }
}
async function actDirList(value) {
  var d = await dirWalk(value, false);
  if (!d) return '폴더에서 그 경로를 찾지 못했습니다.';
  var out = [], base = String(value || '').replace(/\\/g, '/').split('/').filter(function (p) { return p && p !== '.'; }).join('/');
  async function walk(dir, prefix) {
    var ents = [];
    for await (var ent of dir.values()) ents.push(ent);
    ents.sort(function (a, b) { return a.name < b.name ? -1 : 1; });
    for (var i = 0; i < ents.length && out.length < 300; i++) {
      var p = prefix ? prefix + '/' + ents[i].name : ents[i].name;
      if (ents[i].kind === 'file') out.push(p); else await walk(ents[i], p);
    }
  }
  await walk(d, base);
  return out.length ? out.join('\n') : '(파일 없음)';
}
async function actDirRead(value) {
  var fh = await dirWalk(value, true);
  if (!fh) return '폴더에서 그 파일을 찾지 못했습니다.';
  var text = await readTextFile(await fh.getFile());
  if (text == null) return '글로 된 파일이 아닙니다.';
  return putMat('폴더 파일 ' + String(value).trim(), text);
}

// ---------- Confluence ----------
function cfErr(status) {
  if (status === 409) return fail('다른 사람이 이 하위 페이지를 먼저 저장했습니다. 왼쪽 목록에서 하위 페이지를 다시 연 뒤 고쳐 주세요.');
  if (status === 401 || status === 403) return fail('Confluence가 막았습니다. 이 페이지 아래에 페이지를 만들고 고칠 권한이 있는지 확인해 주세요.');
  if (status === 400) return fail('Confluence가 받지 않았습니다. 같은 제목의 페이지가 이미 있으면 최상위 정의의 정의 이름을 바꾼 뒤 저장해 주세요.');
  return fail('Confluence에서 읽거나 쓰지 못했습니다 (' + status + ').');
}
async function cf(path, opt, signal) {
  opt = opt || {};
  var res;
  try { res = await fetch(CF.ctx + path, { method: opt.method || 'GET', headers: opt.headers || {}, body: opt.body, credentials: 'same-origin', signal: signal }); }
  catch (e) { if (isAbort(e)) throw e; throw fail('Confluence에 닿지 못했습니다.'); }
  return res;
}
async function cfJson(path, opt) {
  var res = await cf(path, opt);
  if (!res.ok) throw cfErr(res.status);
  try { return await res.json(); } catch (e) { throw cfErr(res.status); }
}
async function cfList() {
  if (!CF.pageId) return;
  try {
    var j = await cfJson('/rest/api/content/' + CF.pageId + '/child/page?limit=200');
    CF.list = (j.results || []).map(function (p) { return { id: String(p.id), name: String(p.title) }; });
  } catch (e) { showErr(e.qb || 'Confluence에 닿지 못했습니다.'); }
  renderLeft();
}
var CDATA_BODY = /<ac:plain-text-body>((?:\s*<!\[CDATA\[[\s\S]*?\]\]>)+)\s*<\/ac:plain-text-body>/g;
function cdataText(s) { var out = '', re = /<!\[CDATA\[([\s\S]*?)\]\]>/g, m; while ((m = re.exec(s))) out += m[1]; return out; }
function cdataOf(text) { return '<![CDATA[' + text.split(']]>').join(']]]]><![CDATA[>') + ']]>'; }
function escHtml(s) { return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
// 저장 형식의 글을 html로 읽을 수 있게 CDATA를 글로 바꾼다
function storageDoc(value) {
  return new DOMParser().parseFromString('<div>' + value.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, function (m, t) { return escHtml(t); }) + '</div>', 'text/html');
}
// 하위 페이지 본문 → {defs, wrap}
function readPageBody(value) {
  var m, re = new RegExp(CDATA_BODY.source, 'g');
  while ((m = re.exec(value))) {
    var text = cdataText(m[1]);
    if (/^\s*#{1,6}\s+\S/.test(text)) {
      var start = m.index + '<ac:plain-text-body>'.length, end = m.index + m[0].length - '</ac:plain-text-body>'.length;
      return { defs: parseTree(text), wrap: { pre: value.slice(0, start), post: value.slice(end) } };
    }
  }
  var defs = [], cur = null, d = storageDoc(value);
  Array.prototype.forEach.call(d.querySelectorAll('h1,h2,h3,h4,h5,h6,li'), function (n) {
    var t = n.tagName.toUpperCase();
    if (t === 'LI') {
      var own = ''; Array.prototype.forEach.call(n.childNodes, function (c) { if (!(c.nodeType === 1 && /^(UL|OL)$/i.test(c.tagName))) own += c.textContent; });
      own = own.replace(/\s+/g, ' ').trim();
      if (cur && own) cur.sents.push('- ' + own);
    } else {
      var name = cleanName(n.textContent);
      if (name) { cur = { level: +t.charAt(1), name: name, sents: [] }; defs.push(cur); }
    }
  });
  return { defs: defs, wrap: null };
}
function wrapIsMacroOnly(w) {
  var s = w.pre + w.post;
  s = s.replace(/<ac:parameter\b[^>]*>[^<]*<\/ac:parameter>/g, '').replace(/<\/?ac:(structured-macro|rich-text-body|plain-text-body)\b[^>]*>/g, '');
  return !s.trim();
}
var WRAP0 = { pre: '<ac:structured-macro ac:name="numberedheadings"><ac:parameter ac:name="start-numbering-at">h2</ac:parameter><ac:rich-text-body><ac:structured-macro ac:name="markdown"><ac:plain-text-body>', post: '</ac:plain-text-body></ac:structured-macro></ac:rich-text-body></ac:structured-macro>' };
function pageBody(wrap) {
  var w = wrap || U.wrap || WRAP0, pre = w.pre;
  if (pre.indexOf('start-numbering-at') < 0)
    pre = pre.replace(/<ac:structured-macro\b[^>]*ac:name="numberedheadings"[^>]*>/, function (t) { return t + '<ac:parameter ac:name="start-numbering-at">h2</ac:parameter>'; });
  return pre + cdataOf(treeText(W.defs)) + w.post;
}
async function cfOpen(item) {
  var j = await cfJson('/rest/api/content/' + item.id + '?expand=body.storage,version');
  var value = (j.body && j.body.storage && j.body.storage.value) || '';
  var r = readPageBody(value), w = emptyWork(), att = null;
  try {
    var a = await cfJson('/rest/api/content/' + item.id + '/child/attachment?filename=qna_builder_work.json');
    att = a.results && a.results[0];
    if (att && att._links && att._links.download) {
      var res = await cf(att._links.download);
      if (res.ok) readWork(JSON.parse((await res.text()).replace(/^\uFEFF/, '')), w);
    }
  } catch (e) {}
  w.defs = r.defs;
  replaceWork(w, { id: String(j.id || item.id), name: String(j.title || item.name), version: (j.version && j.version.number) || 1, wrap: r.wrap });
  if (r.wrap && wrapIsMacroOnly(r.wrap)) { U.wrap = r.wrap; saveWork(); }
}
async function cfSpace() {
  if (CF.space) return CF.space;
  CF.space = metaOf('ajs-space-key');
  if (!CF.space) { var j = await cfJson('/rest/api/content/' + CF.pageId + '?expand=space'); CF.space = (j.space && j.space.key) || ''; }
  return CF.space;
}
async function cfSave() {
  var unit = U.unit, j;
  if (!unit) {
    var space = await cfSpace(), title = rootName();
    j = await cfJson('/rest/api/content', { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Atlassian-Token': 'no-check' },
      body: JSON.stringify({ type: 'page', title: title, ancestors: [{ id: CF.pageId }], space: { key: space }, body: { storage: { value: pageBody(null), representation: 'storage' } } }) });
    unit = { id: String(j.id), name: String(j.title || title), version: (j.version && j.version.number) || 1, wrap: null };
  } else {
    j = await cfJson('/rest/api/content/' + unit.id, { method: 'PUT', headers: { 'Content-Type': 'application/json', 'X-Atlassian-Token': 'no-check' },
      body: JSON.stringify({ id: unit.id, type: 'page', title: unit.name, version: { number: (unit.version || 1) + 1 }, body: { storage: { value: pageBody(unit.wrap), representation: 'storage' } } }) });
    unit = { id: unit.id, name: unit.name, version: (j.version && j.version.number) || (unit.version || 1) + 1, wrap: unit.wrap };
  }
  U.unit = unit; saveWork();
  // 첨부 파일 qna_builder_work.json
  var a = await cfJson('/rest/api/content/' + unit.id + '/child/attachment?filename=qna_builder_work.json');
  var att = a.results && a.results[0], fd = new FormData();
  fd.append('file', new Blob([JSON.stringify(workFile(['defs']), null, 2) + '\n'], { type: 'application/json' }), 'qna_builder_work.json');
  fd.append('minorEdit', 'true');
  var res = await cf('/rest/api/content/' + unit.id + '/child/attachment' + (att ? '/' + att.id + '/data' : ''), { method: 'POST', headers: { 'X-Atlassian-Token': 'nocheck' }, body: fd });
  if (!res.ok) throw cfErr(res.status);
  await cfList();
}
// Confluence 페이지 읽기
function storageText(value) { return nodeText(storageDoc(value).body, 'AC:PLAIN-TEXT-BODY'); }
async function cfReadPage(path, signal, pick) {
  var res = await cf(path, null, signal);
  if (res.status === 404) return '그런 Confluence 페이지를 찾지 못했습니다.';
  if (!res.ok) return 'Confluence에서 읽지 못했습니다 (' + res.status + ').';
  var j = await res.json(), p = pick ? (j.results && j.results[0]) : j;
  if (!p) return '그런 Confluence 페이지를 찾지 못했습니다.';
  return putMat('Confluence 페이지 ' + p.title, storageText((p.body && p.body.storage && p.body.storage.value) || ''));
}
async function cfTry(fn) {
  try { return await fn(); }
  catch (e) { if (isAbort(e)) throw e; if (e && e.qb === 'Confluence에 닿지 못했습니다.') return 'Confluence에서 읽지 못했습니다 (0).'; throw e; }
}
function actCfPage(value, signal) {
  value = String(value).trim();
  if (/^\d+$/.test(value)) return cfTry(function () { return cfReadPage('/rest/api/content/' + value + '?expand=body.storage', signal, false); });
  return cfReadByTitle(value, '', signal);
}
function cfReadByTitle(title, space, signal) {
  return cfTry(async function () {
    if (!space) { try { space = metaOf('ajs-space-key') || CF.space; } catch (e) {} }
    return cfReadPage('/rest/api/content?title=' + encodeURIComponent(title) + (space ? '&spaceKey=' + encodeURIComponent(space) : '') + '&expand=body.storage', signal, true);
  });
}
function cfLines(path, signal, max, none) {
  return cfTry(async function () {
    var res = await cf(path, null, signal);
    if (res.status === 404) return '그런 Confluence 페이지를 찾지 못했습니다.';
    if (!res.ok) return 'Confluence에서 읽지 못했습니다 (' + res.status + ').';
    var j = await res.json(), rs = (j.results || []).slice(0, max);
    return rs.length ? rs.map(function (p) { return p.id + ' | ' + p.title; }).join('\n') : none;
  });
}
function actCfChildren(value, signal) {
  var id = String(value).trim();
  if (!/^\d+$/.test(id)) id = CF.pageId;
  return cfLines('/rest/api/content/' + id + '/child/page?limit=200', signal, 200, '(하위 페이지 없음)');
}
function actCfSearch(value, signal) {
  var q = String(value).trim().replace(/["\\]/g, ' ');
  return cfLines('/rest/api/content/search?cql=' + encodeURIComponent('type=page and text ~ "' + q + '"') + '&limit=10', signal, 10, '(찾은 페이지 없음)');
}
// ---------- 화면: 칸, 정의 트리 표시, 고치기, 문답 ----------
var E = {};
var PROG = { t0: 0, timer: null, p: null, again: false };
var SUF = ' 뽑은 고유어는 정의로 세우지 말고 고유어 후보로만 알려 줘.';
var BUSY_NOTE = '문답 빌더가 작성하는 중입니다. 답이 온 뒤에 다시 눌러 주세요.';
var EMPTY_TREE = '아직 정의가 없습니다. 오른쪽에서 정리하고 싶은 대상을 말하면 최상위 정의부터 여기에 작성됩니다. 이미 적어 둔 글이나 파일이 있으면 문답에 붙여 넣거나 자료 붙이기로 건네세요. 주소를 적으면 문답 빌더가 읽어 봅니다. 화면에 적힌 정의 트리, 정의 문장 같은 말에 마우스를 올리면 그 말의 풀이가 나옵니다.';
var FIRST_SAY = '무엇을 정리하고 싶으신가요? 아래의 빠른 말을 눌러도 되고, 고치기를 켜고 정의 이름을 누르면 그 정의에 할 수 있는 일이 나오고, Ctrl+Shift+P로 명령을 찾아도 됩니다.';
var REDO_TIP = '이 답을 버리고 같은 말로 다시 받습니다. 이 답으로 바뀐 정의 트리, 고유어 후보, 빌드 산출물, 사용자의 자료도 답을 받기 전으로 돌아갑니다.';
var QUICK = ['제안해 줘', '고유어를 뽑아봐', '점검해봐', '다음 정의 트리 레벨로', '빠진 내용을 물어봐'];
var ICON = {
  list: ['M4 6h3M4 12h3M4 18h3M10 6h10M10 12h10M10 18h10'],
  chat: ['M4 5h16v11H10l-5 4v-4H4z'],
  check: ['M12 3l8 3v6c0 4.4-3.3 7.7-8 9-4.7-1.3-8-4.6-8-9V6z', 'M9 12l2 2 4-4'],
  clip: ['M19.5 11.5l-8 8a5 5 0 0 1-7-7l8.5-8.5a3.4 3.4 0 0 1 4.8 4.8L9.5 17a1.8 1.8 0 0 1-2.6-2.6L14 7.5'],
  gear: ['M4 7h9M17 7h3M4 17h3M11 17h9', 'M15 5v4M9 15v4'],
  bulb: ['M9 18h6M10 21h4', 'M12 3a6 6 0 0 0-4 10.5c.7.7 1 1.5 1 2.5h6c0-1 .3-1.8 1-2.5A6 6 0 0 0 12 3z']
};

function B(label, fn, o) {
  o = o || {};
  var b = el('button', { type: 'button', cls: o.cls, title: o.title, disabled: o.disabled, 'data-k': o.k || label, 'aria-label': o.aria, 'aria-pressed': o.pressed == null ? null : String(o.pressed) }, label);
  if (fn) b.addEventListener('click', fn);
  return b;
}
function term(e, names) {
  e.setAttribute('data-qb-term', names.join('|'));
  if (!/^(BUTTON|INPUT|TEXTAREA)$/.test(e.tagName)) { e.setAttribute('tabindex', '0'); e.className += (e.className ? ' ' : '') + 'qb-term'; }
  return e;
}
function saveFeature() { return !CL.inside && (CONF ? !!CF.pageId : FS.can); }
function showNote(text) { U.log.push({ k: 'note', text: text }); renderLog(); }
function showErr(text) { U.log.push({ k: 'err', text: text }); renderLog(); if (U.narrow && U.npane !== 'chat' && !E.veil) { /* 오류 알림은 문답 칸에 남는다 */ } }

// 두 번 눌러야 하는 버튼
var ARM_NOW = false;
function arm(key, fn) {
  if (U.armed[key]) { clearTimeout(U.armed[key]); delete U.armed[key]; fn(); return; }
  disarmAll();
  U.armed[key] = setTimeout(function () { delete U.armed[key]; renderAll(); }, 3000);
  ARM_NOW = true;
  renderAll();
}
function disarm(key) { if (U.armed[key]) { clearTimeout(U.armed[key]); delete U.armed[key]; } }
// 한 번 더 누르라는 글로 바뀐 버튼을 처음 글로 돌린다. 돌린 것이 있었는지를 돌려준다
function disarmAll() {
  var ks = Object.keys(U.armed);
  ks.forEach(disarm);
  return ks.length > 0;
}
// 초점이 놓인 자리가 없는지
function lostFocus() { var a = doc.activeElement; return !a || a === doc.body || a === doc.documentElement || !a.isConnected; }
// 초점이 놓인 자리가 없으면 말 적는 칸에 둔다. 터치 화면에서는 자판이 올라오지 않도록 그대로 둔다
function focusSay() { if (!TOUCH && !E.veil && lostFocus() && E.say.offsetParent) E.say.focus({ preventScroll: true }); }
function focusKey(key) { var e = key ? BOX.querySelector('[data-k="' + key + '"]') : null; if (e && !e.disabled) { e.focus({ preventScroll: true }); return true; } return false; }

// 정의 트리가 바뀐 뒤: 화면의 정의 트리 점검을 다시 하고 고른 자리를 살핀다
function afterTree() {
  var r = checkTree(W.defs);
  U.sugg = r.list; U.missing = r.missing;
  var i = U.sel == null ? -1 : indexOfDef(W.defs, U.sel);
  if (i < 0) { U.sel = null; U.selSent = -1; U.menu = false; }
  else if (U.selSent >= W.defs[i].sents.length) { U.selSent = -1; U.menu = false; }
}

// ---------- 뼈대 ----------
function mount() {
  BOX.className = (BOX.className ? BOX.className + ' ' : '') + (CONF ? 'qb-conf' : 'qb-page');
  clear(BOX);
  BOX.appendChild(el('style', { text: QB_CSS }));
  E.top = el('div', { cls: 'qb-top' });
  E.rail = el('div', { cls: 'qb-rail', role: 'toolbar', 'aria-label': '칸 버튼' });
  E.saves = el('div', { cls: 'qb-saves' });
  E.files = el('div', { cls: 'qb-files' });
  E.listhead = el('div', { cls: 'qb-listhead' });
  E.list = el('div', { cls: 'qb-list', role: 'tree', 'aria-label': '정의 트리 목록' });
  E.gloss = el('div', { cls: 'qb-gloss', 'aria-live': 'polite', hidden: true });
  E.left = el('div', { cls: 'qb-left' }, E.saves, E.files, E.listhead, E.list, E.gloss);
  E.s1 = splitter('left'); E.s2 = splitter('chat'); E.s3 = splitter('bottom');
  E.ctabs = el('div', { cls: 'qb-tabs' });
  E.body = el('div', { cls: 'qb-body' });
  E.body.addEventListener('click', bodyDouble, true);
  E.outs = el('div', { cls: 'qb-outs' });
  E.pfile = el('div', { cls: 'qb-pfile' });
  E.btabs = el('div', { cls: 'qb-tabs' });
  E.blist = el('div', { cls: 'qb-blist' });
  E.bottom = el('div', { cls: 'qb-bottom' }, E.btabs, E.blist);
  E.center = el('div', { cls: 'qb-center' }, E.ctabs, E.body, E.outs, E.pfile, E.s3, E.bottom);
  // 문답 칸
  E.restart = B('문답 새로 시작', restartChat, { k: 'restart', title: '문답에 오간 말을 비우고 처음부터 다시 문답합니다. 정의 트리와 사용자의 자료는 그대로 둡니다.' });
  E.log = el('div', { cls: 'qb-log', role: 'log', 'aria-label': '문답에 오간 말' });
  E.mats = el('div', { cls: 'qb-mats' });
  E.quick = el('div', { cls: 'qb-quick' });
  E.say = el('textarea', { cls: 'qb-say', rows: '2', 'aria-label': '문답 빌더에게 할 말', placeholder: TOUCH ? '질문에 답하거나 할 일을 말하세요. Enter는 줄바꿈입니다.' : '질문에 답하거나 할 일을 말하세요' });
  E.send = B('보내기', function () { if (U.busy) stopSend(); else sendBox(); }, { cls: 'qb-send', k: 'send' });
  E.chat = el('div', { cls: 'qb-chat' },
    el('div', { cls: 'qb-chathead' }, term(el('span', { cls: 'qb-hd', text: '문답 빌더의 문답' }), ['문답 빌더의 문답']), E.restart),
    E.log,
    el('div', { cls: 'qb-compose' }, E.mats, E.quick, el('div', { cls: 'qb-sendrow' }, E.say, E.send)));
  E.work = el('div', { cls: 'qb-work' }, E.rail, E.left, E.s1, E.center, E.s2, E.chat);
  E.status = el('div', { cls: 'qb-status' });
  E.nav = el('div', { cls: 'qb-nav' });
  BOX.appendChild(E.top); BOX.appendChild(E.work); BOX.appendChild(E.status); BOX.appendChild(E.nav);

  E.say.addEventListener('input', sizeSay);
  E.say.addEventListener('keydown', function (e) {
    if (e.key !== 'Enter' || composing(e)) return;
    if (TOUCH || e.shiftKey) return;
    e.preventDefault();
    if (!U.busy) sendBox();
  });
  // 파일을 문답 칸에 끌어다 놓기
  var depth = 0;
  function hasFiles(e) { var t = e.dataTransfer && e.dataTransfer.types; return !!t && Array.prototype.indexOf.call(t, 'Files') >= 0; }
  E.chat.addEventListener('dragenter', function (e) { if (!hasFiles(e)) return; e.preventDefault(); depth++; E.chat.classList.add('qb-drop'); });
  E.chat.addEventListener('dragover', function (e) { if (hasFiles(e)) e.preventDefault(); });
  E.chat.addEventListener('dragleave', function (e) { if (!hasFiles(e)) return; if (--depth <= 0) { depth = 0; E.chat.classList.remove('qb-drop'); } });
  E.chat.addEventListener('drop', function (e) {
    if (!hasFiles(e)) return;
    e.preventDefault(); depth = 0; E.chat.classList.remove('qb-drop');
    attach(Array.prototype.slice.call(e.dataTransfer.files || []));
  });
  // zip 파일 하나를 가운데 칸에 끌어다 놓기: 프로젝트 파일 보기
  E.center.addEventListener('dragover', function (e) { if (hasFiles(e)) e.preventDefault(); });
  E.center.addEventListener('drop', function (e) {
    if (!hasFiles(e)) return;
    e.preventDefault();
    var fs = Array.prototype.slice.call(e.dataTransfer.files || []).filter(function (f) { return /\.zip$/i.test(f.name); });
    if (fs.length) pvOpenZip(fs[0]);
  });
  glossInit();
  doc.addEventListener('keydown', onKey, true);
  doc.addEventListener('mousedown', function (e) {
    if (U.menu && !(e.target.closest && (e.target.closest('.qb-menu') || e.target.closest('.qb-bulb')))) { U.menu = false; renderBody(); }
  }, true);
  // 한 번 더 누르기: 다른 자리를 누르면 처음 글로 돌린다. 누른 자리가 할 일을 마친 뒤에 돌린다
  doc.addEventListener('click', function () {
    if (ARM_NOW) { ARM_NOW = false; return; }
    if (disarmAll()) renderAll();
  });
  if (window.ResizeObserver) new ResizeObserver(onResize).observe(BOX);
  window.addEventListener('resize', onResize);
  onResize();
}
function sizeSay() {
  E.say.style.height = 'auto';
  E.say.style.height = Math.min(190, Math.max(54, E.say.scrollHeight + 2)) + 'px';
}
function onResize() {
  var narrow = BOX.clientWidth <= 900;
  if (narrow !== U.narrow) { U.narrow = narrow; BOX.classList.toggle('qb-narrow', narrow); renderAll(); }
  else layout();
}

// ---------- 칸 나눔 줄 ----------
function splitter(which) {
  var horiz = which === 'bottom';
  var s = el('div', { cls: 'qb-split ' + (horiz ? 'qb-h' : 'qb-v'), role: 'separator', tabindex: '0', 'aria-orientation': horiz ? 'horizontal' : 'vertical',
    title: horiz ? '끌어서 높이를 바꿉니다. 두 번 누르면 처음 높이로 돌아갑니다.' : '끌어서 너비를 바꿉니다. 두 번 누르면 처음 너비로 돌아갑니다.' });
  function set(v) { U.size[which] = clampSize(which, v); layout(); }
  s.addEventListener('pointerdown', function (e) {
    if (e.button) return;
    e.preventDefault(); s.focus();
    var x0 = e.clientX, y0 = e.clientY, v0 = which === 'left' ? E.left.offsetWidth : which === 'chat' ? E.chat.offsetWidth : E.bottom.offsetHeight;
    s.classList.add('qb-drag'); BOX.classList.add('qb-resizing');
    try { s.setPointerCapture(e.pointerId); } catch (er) {}
    function move(ev) { set(which === 'left' ? v0 + ev.clientX - x0 : which === 'chat' ? v0 - (ev.clientX - x0) : v0 - (ev.clientY - y0)); }
    function up() {
      s.removeEventListener('pointermove', move); s.removeEventListener('pointerup', up); s.removeEventListener('pointercancel', up);
      s.classList.remove('qb-drag'); BOX.classList.remove('qb-resizing'); saveLayout();
    }
    s.addEventListener('pointermove', move); s.addEventListener('pointerup', up); s.addEventListener('pointercancel', up);
  });
  s.addEventListener('keydown', function (e) {
    var d = 0;
    if (horiz) { if (e.key === 'ArrowUp') d = 16; else if (e.key === 'ArrowDown') d = -16; }
    else if (e.key === 'ArrowLeft') d = which === 'left' ? -16 : 16;
    else if (e.key === 'ArrowRight') d = which === 'left' ? 16 : -16;
    if (!d) return;
    e.preventDefault(); set(U.size[which] + d); saveLayout();
  });
  s.addEventListener('dblclick', function () { set(SIZE0[which]); saveLayout(); });
  return s;
}
function clampSize(which, v) {
  if (which === 'bottom') return Math.round(Math.max(60, Math.min(v, Math.max(60, E.center.clientHeight - 140))));
  var total = E.work.clientWidth - (U.narrow ? 0 : 44) - 10;
  var other = which === 'left' ? (U.panes.chat ? E.chat.offsetWidth : 0) : (U.panes.left ? E.left.offsetWidth : 0);
  var min = which === 'left' ? 160 : 260;
  return Math.round(Math.max(min, Math.min(v, Math.max(min, total - other - 320))));
}
function saveLayout() { lsSet(KEY_LAYOUT, JSON.stringify(U.size)); }
function layout() {
  var n = U.narrow, p = U.panes;
  E.left.hidden = n ? U.npane !== 'left' : !p.left;
  E.center.hidden = n ? U.npane !== 'center' : false;
  E.chat.hidden = n ? U.npane !== 'chat' : !p.chat;
  E.s1.hidden = n || !p.left; E.s2.hidden = n || !p.chat;
  E.bottom.hidden = !p.bottom; E.s3.hidden = !p.bottom;
  E.left.style.flexBasis = n ? '' : U.size.left + 'px';
  E.chat.style.flexBasis = n ? '' : U.size.chat + 'px';
  E.bottom.style.flexBasis = Math.max(60, Math.min(U.size.bottom, Math.max(60, E.center.clientHeight - 140))) + 'px';
  E.body.hidden = U.tab !== 'tree'; E.outs.hidden = U.tab !== 'outs'; E.pfile.hidden = U.tab !== 'files';
}

// ---------- 다시 그리기 ----------
function renderAll() {
  var a = doc.activeElement, key = a && BOX.contains(a) && a.getAttribute ? a.getAttribute('data-k') : null;
  BOX.classList.toggle('qb-edit', U.edit);
  if (CONF) BOX.classList.toggle('qb-full', U.full);
  renderTop(); renderRail(); renderLeft(); renderCenter(); renderBottom(); renderChat(); renderStatus(); renderNav(); layout();
  if (key && !(U.editing && E.ed)) {
    var all = BOX.querySelectorAll('[data-k]'), i;
    for (i = 0; i < all.length; i++) if (all[i].getAttribute('data-k') === key) { if (all[i] !== doc.activeElement && !all[i].disabled) all[i].focus({ preventScroll: true }); break; }
  }
}
function renderTop() {
  clear(E.top);
  E.top.appendChild(el('div', { cls: 'qb-brand', text: '문답 빌더' }));
  var f = el('button', { type: 'button', cls: 'qb-find', 'data-k': 'find', 'aria-label': '명령 찾기', onclick: openCmd },
    el('span', { text: '명령 찾기. 예: 고유어 뽑기' }), el('span', { cls: 'qb-kbd', text: 'Ctrl+Shift+P' }));
  E.top.appendChild(f);
  var right = el('div', { cls: 'qb-topright' });
  if (rootName()) right.appendChild(el('span', { cls: 'qb-rootname', text: rootName(), title: rootName() }));
  if (CONF) right.appendChild(B(U.full ? '작게 보기' : '크게 보기', function () { U.full = !U.full; renderAll(); onResize(); }, { k: 'full' }));
  E.top.appendChild(right);
}
function railBtn(name, icon, on, fn) {
  var b = el('button', { type: 'button', title: name, 'aria-label': name, 'data-k': 'rail-' + name, 'aria-pressed': on == null ? null : String(on), cls: on ? 'qb-on' : null, onclick: fn });
  b.appendChild(svg(ICON[icon]));
  return b;
}
function togglePane(k) { U.panes[k] = !U.panes[k]; renderAll(); }
function renderRail() {
  clear(E.rail);
  E.rail.appendChild(railBtn('정의 트리 목록', 'list', U.panes.left, function () { togglePane('left'); }));
  E.rail.appendChild(railBtn('문답 빌더의 문답', 'chat', U.panes.chat, function () { togglePane('chat'); }));
  E.rail.appendChild(railBtn('정의 트리 점검', 'check', U.panes.bottom, function () { togglePane('bottom'); }));
  E.rail.appendChild(railBtn('사용자의 자료 붙이기', 'clip', null, function () { if (!U.panes.chat) { U.panes.chat = true; renderAll(); } attachPick(); }));
  E.rail.appendChild(el('div', { cls: 'qb-grow' }));
  if (!CL.inside) E.rail.appendChild(railBtn('LLM과 MCP 설정', 'gear', null, openSettings));
}
function renderNav() {
  clear(E.nav);
  if (!U.narrow) return;
  function nb(label, pane) {
    var b = B(label, function () { setNarrowPane(pane); }, { k: 'nav-' + label, cls: U.npane === pane ? 'qb-on' : null });
    if (pane === 'center' && U.treeDot) b.appendChild(el('span', { cls: 'qb-dot', 'aria-label': '정의 트리가 바뀜' }));
    return b;
  }
  E.nav.appendChild(nb('문답', 'chat')); E.nav.appendChild(nb('정의 트리', 'center')); E.nav.appendChild(nb('목록', 'left'));
  if (!CL.inside) E.nav.appendChild(B('설정', openSettings, { k: 'nav-설정' }));
}
function setNarrowPane(p) {
  U.npane = p;
  if (p === 'center') U.treeDot = false;
  renderAll();
  if (p === 'chat') scrollLog(true);
}

// ---------- 왼쪽 칸 ----------
function renderLeft() {
  clear(E.saves); clear(E.files); clear(E.listhead); clear(E.list);
  var defs = W.defs, open = listOpen();
  E.saves.hidden = !saveFeature();
  if (saveFeature()) {
    var head = el('div', { cls: 'qb-savehead' });
    head.appendChild(el('span', { cls: 'qb-savetitle', text: CONF ? '하위 페이지' : FS.dir ? '폴더 ' + FS.dir.name : '폴더를 열지 않음', title: !CONF && FS.dir ? FS.dir.name : null }));
    if (!CONF) head.appendChild(B(FS.dir ? '다른 폴더 열기' : FS.stored ? '폴더 다시 열기' : '폴더 열기', function () { dirPick(!FS.dir && !!FS.stored); }, { k: 'folder', disabled: U.busy || U.io }));
    E.saves.appendChild(head);
    if (open) {
      var items = CONF ? CF.list : FS.list, lst = el('div', { cls: 'qb-savelist' });
      if (!items.length) lst.appendChild(el('div', { cls: 'qb-empty', text: '저장한 정의 트리가 없습니다.' }));
      items.forEach(function (it) {
        var cur = U.unit && (CONF ? U.unit.id === it.id : U.unit.name === it.name), key = 'unit-' + it.id;
        lst.appendChild(B(U.armed[key] ? '저장 안 한 변경을 버리려면 한 번 더' : it.name, function () {
          if (U.busy || U.io) return;
          if (U.dirty) arm(key, function () { openUnit(it); }); else openUnit(it);
        }, { k: key, cls: (cur ? 'qb-cur ' : '') + (U.armed[key] ? 'qb-armed' : ''), title: it.name }));
      });
      E.saves.appendChild(lst);
      var foot = el('div', { cls: 'qb-savefoot' }, B(U.armed.newtree ? '저장 안 한 변경을 버리려면 한 번 더' : '새 정의 트리', newTreeBtn, { k: 'newtree', cls: U.armed.newtree ? 'qb-armed' : null, disabled: U.busy || U.io }));
      E.saves.appendChild(foot);
    }
  }
  // 파일 버튼을 모은 줄
  if (!CL.inside) E.files.appendChild(B(U.armed.savedel ? '한 번 더 누르면 파일 ' + U.staleN + '개를 지우고 저장' : U.saving ? '저장 중' : U.dirty && defs.length ? '저장 ●' : '저장', saveUnit, { k: 'save', cls: U.armed.savedel ? 'qb-armed' : null, disabled: !defs.length || !saveFeature() || U.busy || U.io }));
  E.files.appendChild(B(U.armed.imp ? '한 번 더 누르면 지금 것을 바꿉니다' : '가져오기', importBtn, { k: 'imp', cls: U.armed.imp ? 'qb-armed' : null, disabled: U.busy }));
  if (U.tab !== 'outs') {
    E.files.appendChild(B('내보내기', CL.inside ? exportTree : exportMany, { k: 'exp', disabled: !defs.length }));
    E.files.appendChild(B(U.copyMsg || '복사', copyTree, { k: 'copy', disabled: !defs.length }));
  }
  E.files.appendChild(B(U.armed.reset ? '한 번 더 누르면 지웁니다' : '새로 시작', resetBtn, { k: 'reset', cls: U.armed.reset ? 'qb-armed' : null, disabled: U.busy }));
  // 프로젝트 파일 탭을 연 동안에는 정의 트리 목록의 자리에 프로젝트 파일 목록
  if (U.tab === 'files' && PV.files) { pvRenderList(); return; }
  E.list.setAttribute('aria-label', '정의 트리 목록');
  // 정의 트리 목록
  E.listhead.appendChild(term(el('span', { cls: 'qb-hd', text: '정의 트리' }), ['정의 트리']));
  var anyKids = defs.some(function (d, i) { return hasKids(defs, i); });
  if (anyKids) {
    E.listhead.appendChild(el('span', { cls: 'qb-count', text: '정의 ' + defs.length }));
    E.listhead.appendChild(B('모두 열기', function () { U.closed = {}; renderLeft(); }, { k: 'openall' }));
    E.listhead.appendChild(B('모두 닫기', function () { W.defs.forEach(function (d, i) { if (hasKids(W.defs, i)) U.closed[d.name] = 1; }); renderLeft(); }, { k: 'closeall' }));
  }
  var nums = numbersOf(defs), paths = defPaths(defs), warn = {}, hideBelow = 0;
  U.sugg.forEach(function (s) { warn[s.name] = 1; });
  defs.forEach(function (d, i) {
    if (hideBelow && d.level > hideBelow) return;
    hideBelow = 0;
    var kids = hasKids(defs, i), shut = kids && U.closed[d.name];
    if (shut) hideBelow = d.level;
    var row = el('div', { cls: 'qb-row' + (U.sel === d.name ? ' qb-cur' : ''), role: 'treeitem', tabindex: U.sel === d.name ? '0' : '-1', 'data-k': 'row-' + i, 'aria-level': String(d.level), 'aria-expanded': kids ? String(!shut) : null, 'aria-selected': String(U.sel === d.name), title: d.name + '\n' + MF_DIR + '/' + paths[i],
      style: 'padding-left:' + (4 + (d.level - 1) * (U.narrow ? 10 : 14)) + 'px' });
    if (kids) row.appendChild(el('button', { type: 'button', cls: 'qb-tri', tabindex: '-1', 'aria-label': shut ? '아래 정의 열기' : '아래 정의 닫기', text: shut ? '▶' : '▼', onclick: function (e) { e.stopPropagation(); toggleClosed(d.name); } }));
    else row.appendChild(el('span', { cls: 'qb-notri' }));
    if (nums[i]) row.appendChild(el('span', { cls: 'qb-num', text: nums[i] }));
    row.appendChild(el('span', { cls: 'qb-rowname', text: d.name }));
    if (warn[d.name]) row.appendChild(el('span', { cls: 'qb-dot', title: '점검 제안이 있습니다' }));
    row.appendChild(el('span', { cls: 'qb-rowcnt', text: String(d.sents.length) }));
    row.addEventListener('click', function () { gotoDef(d.name, true); });
    row.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight' && kids && shut) { e.preventDefault(); toggleClosed(d.name); }
      else if (e.key === 'ArrowLeft' && kids && !shut) { e.preventDefault(); toggleClosed(d.name); }
      else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); gotoDef(d.name, true); }
      else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        var rows = E.list.querySelectorAll('.qb-row'), at = Array.prototype.indexOf.call(rows, row), nx = rows[at + (e.key === 'ArrowDown' ? 1 : -1)];
        if (nx) { e.preventDefault(); row.setAttribute('tabindex', '-1'); nx.setAttribute('tabindex', '0'); nx.focus(); }
      }
    });
    E.list.appendChild(row);
  });
  // Tab 글쇠가 멈추는 줄은 하나: 고른 정의의 줄, 그 줄이 보이지 않으면 첫 줄
  if (E.list.firstChild && !E.list.querySelector('.qb-row[tabindex="0"]')) E.list.firstChild.setAttribute('tabindex', '0');
}
function toggleClosed(name) {
  if (U.closed[name]) delete U.closed[name]; else U.closed[name] = 1;
  var a = doc.activeElement, key = a && a.getAttribute && a.getAttribute('data-k');
  renderLeft();
  if (key) { var r = E.list.querySelector('[data-k="' + key + '"]'); if (r) { var z = E.list.querySelector('.qb-row[tabindex="0"]'); if (z) z.setAttribute('tabindex', '-1'); r.setAttribute('tabindex', '0'); r.focus(); } }
}
function openAncestors(name) {
  var i = indexOfDef(W.defs, name);
  while (i >= 0) { i = parentOf(W.defs, i); if (i >= 0) delete U.closed[W.defs[i].name]; }
}
function selectDef(name, sent) {
  if (U.sel !== name) openAncestors(name);
  U.sel = name; U.selSent = sent == null ? -1 : sent; U.menu = false;
}
// 정의 트리 본문을 그 정의의 자리로 옮긴다. pick이면 그 정의를 고른다.
function gotoDef(name, pick) {
  var i = indexOfDef(W.defs, name);
  if (i < 0) return;
  if (pick) selectDef(name); else openAncestors(name);
  U.tab = 'tree';
  if (U.narrow) { U.npane = 'center'; U.treeDot = false; }
  renderAll();
  var d = E.body.querySelector('[data-def="' + i + '"]');
  if (d) E.body.scrollTop = Math.max(0, d.offsetTop - 10);
  if (lostFocus()) focusKey('name-' + i);
}
function newTreeBtn() {
  if (U.busy || U.io) return;
  if (U.dirty) arm('newtree', newTree); else newTree();
}
function importBtn() {
  if (U.busy) return;
  if (U.tab === 'outs') { importPick('out'); return; }
  if (W.defs.length) arm('imp', function () { renderAll(); importPick('tree'); }); else importPick('tree');
}
function resetBtn() {
  if (U.busy) return;
  if (W.turns.length || W.defs.length) arm('reset', resetAll); else resetAll();
}
function resetAll() {
  cancelEdit(); pushUndo('새로 시작');
  W.turns = []; W.defs = []; W.mats = []; W.cands = []; W.outs = [];
  U.log = []; U.unit = null; U.sel = null; U.selSent = -1; U.recent = {}; U.closed = {}; U.tab = 'tree';
  afterTree(); U.dirty = false; U.last = null; saveWork();
  renderAll();
}
function copyTree() {
  var text = treeText(W.defs);
  function done(ok) {
    U.copyMsg = ok ? '복사했습니다' : '복사하지 못했습니다'; renderLeft();
    setTimeout(function () { U.copyMsg = ''; renderLeft(); }, 1600);
  }
  function old() {
    var ta = el('textarea', { style: 'position:absolute;left:-9999px;top:0;width:1px;height:1px' }); ta.value = text;
    BOX.appendChild(ta); ta.select();
    var ok = false; try { ok = doc.execCommand('copy'); } catch (e) {}
    BOX.removeChild(ta); done(ok);
  }
  try { if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(function () { done(true); }, old); else old(); }
  catch (e) { old(); }
}

// ---------- 가운데 칸 ----------
function tab(label, on, fn, terms, key) {
  var t = el('button', { type: 'button', cls: 'qb-tab', role: 'tab', 'aria-selected': String(on), 'data-k': key, onclick: fn }, label);
  return terms ? term(t, terms) : t;
}
function renderCenter() {
  clear(E.ctabs);
  E.ctabs.setAttribute('role', 'tablist');
  E.ctabs.appendChild(tab('정의 트리', U.tab === 'tree', function () { U.tab = 'tree'; renderAll(); }, ['정의 트리'], 'tab-tree'));
  E.ctabs.appendChild(tab('빌드 산출물 ' + W.outs.length, U.tab === 'outs', function () { cancelEdit(); U.tab = 'outs'; renderAll(); }, ['빌드 산출물'], 'tab-outs'));
  if (U.tab === 'files' && !PV.files) U.tab = 'tree';
  if (PV.files) E.ctabs.appendChild(tab('프로젝트 파일 ' + PV.order.length, U.tab === 'files', function () { cancelEdit(); U.tab = 'files'; renderAll(); }, null, 'tab-files'));
  E.ctabs.appendChild(el('span', { cls: 'qb-sp' }));
  var tools = el('span', { cls: 'qb-tools' });
  tools.appendChild(B('되돌리기', undo, { k: 'undo', title: '정의 트리를 바꾸기 바로 앞으로 되돌립니다. 스무 번까지 됩니다.' }));
  var eb = B('고치기', toggleEdit, { k: 'edit', pressed: U.edit, cls: U.edit ? 'qb-on' : null, title: '켜면 정의 문장을 직접 고치고 정의에 할 수 있는 일을 고를 수 있습니다. 끄면 글과 링크만 보입니다.' });
  eb.addEventListener('mousedown', function () { if (U.edit) cancelEdit(); });
  tools.appendChild(eb);
  E.ctabs.appendChild(tools);
  if (U.tab === 'tree') renderBody(); else if (U.tab === 'files') pvRenderFile(); else renderOuts();
}
function toggleEdit() {
  cancelEdit();
  U.edit = !U.edit; U.menu = false;
  lsSet(KEY_VIEW, U.edit ? 'edit' : '1');
  renderAll();
}
function undo() {
  if (U.busy) return;
  cancelEdit();
  var cur = JSON.stringify([packDefs(W.defs), W.cands]), u = null;
  while (U.undo.length) {
    var x = U.undo.pop();
    if (JSON.stringify([packDefs(x.defs), x.cands]) !== cur) { u = x; break; }
  }
  if (!u) { saveWork(); showNote('되돌릴 것이 없습니다.'); return; }
  W.defs = u.defs; W.cands = u.cands; U.recent = {};
  changed();
  showNote('되돌렸습니다: ' + u.why);
  renderAll();
}

var lastPick = null;
function renderBody(force) {
  if (U.tab !== 'tree') return;
  if (!force && U.editing && E.ed && E.ed.isConnected) return;
  var top = E.body.scrollTop, defs = W.defs, nums = numbersOf(defs), ed = U.editing;
  clear(E.body); E.ed = null;
  var candRe = U.edit && W.cands.length ? namesRe(W.cands.map(function (c) { return c[0]; })) : null;
  var addrs = {};
  defs.forEach(function (d, i) { var a = addrOf(d.name); if (!(a in addrs)) addrs[a] = d.name; });
  if (!defs.length) {
    E.body.appendChild(el('div', { cls: 'qb-none', text: EMPTY_TREE }));
    if (U.edit) {
      if (ed && ed.kind === 'root') E.body.appendChild(el('div', { cls: 'qb-def qb-root' }, nameEditor('', applyNewRoot)));
      else E.body.appendChild(B('+ 최상위 정의', function () { if (!U.busy) startEdit({ kind: 'root' }); }, { cls: 'qb-add', k: 'addroot', title: '최상위 정의를 직접 적어 넣습니다', disabled: U.busy }));
    }
  }
  var indent = U.narrow ? 10 : 22;
  defs.forEach(function (d, i) {
    var sel = U.sel === d.name;
    var box = el('div', { cls: 'qb-def' + (d.level === 1 ? ' qb-root' : '') + (U.recent[d.name] ? ' qb-recent' : '') + (sel ? ' qb-sel' : ''), 'data-def': String(i), style: 'padding-left:' + (d.level - 1) * indent + 'px' });
    if (ed && ed.kind === 'name' && ed.def === i) box.appendChild(nameEditor(d.name, function (v) { applyRename(i, v); }));
    else {
      var nb = el('button', { type: 'button', cls: 'qb-nameb', 'data-k': 'name-' + i, 'aria-pressed': String(sel && U.selSent < 0) },
        nums[i] ? el('span', { cls: 'qb-num', text: nums[i] }) : null, el('span', { text: d.name }));
      nb.addEventListener('click', function (e) { nameClick(i, e); });
      box.appendChild(el('div', { cls: 'qb-name', role: 'heading', 'aria-level': String(d.level) }, nb));
    }
    if (sel) box.appendChild(el('div', { cls: 'qb-path', 'data-k': 'path', text: MF_DIR + '/' + defPaths(defs)[i] }));
    if (U.edit && sel) {
      var nc = W.cands.filter(function (c) { return c[1] === d.name; }).length;
      box.appendChild(el('div', { cls: 'qb-acts' },
        term(B(nc ? '고유어 뽑기 · 후보 ' + nc : '고유어 뽑기', function () { CMD.candDef(); }, { k: 'a-cand' }), ['고유어 후보', '고유어']),
        B('빠진 내용 질문', function () { CMD.askMissing(); }, { k: 'a-miss', title: '이 정의에 빠진 내용이 있는지 문답 빌더가 질문합니다' }),
        B('제안 받기', function () { CMD.suggest(); }, { k: 'a-sugg', title: '이 정의에 적을 내용을 문답 빌더가 제안합니다' }),
        term(B('정의 이름 변경', function () { CMD.renameAsk(); }, { k: 'a-ren' }), ['정의 이름'])));
      var kids = subEnd(defs, i) - i - 1;
      box.appendChild(el('div', { cls: 'qb-acts' },
        el('span', { cls: 'qb-lab', text: '직접' }),
        B('이름 고치기', function () { if (!U.busy) startEdit({ kind: 'name', def: i }); }, { k: 'd-ren', disabled: U.busy, title: '정의 이름을 직접 고칩니다. 이 정의로 가는 링크도 함께 바뀝니다' }),
        B('아래에 정의 추가', function () { addBelow(i); }, { k: 'd-add', disabled: U.busy, title: '이 정의의 바로 아래에 정의를 직접 적어 넣습니다' }),
        B(U.armed.deldef ? (kids ? '한 번 더 누르면 아래 정의 ' + kids + '개와 함께 지웁니다' : '한 번 더 누르면 지웁니다') : '정의 삭제', function () { if (!U.busy) arm('deldef', function () { deleteDef(i); }); },
          { k: 'd-del', disabled: U.busy, cls: U.armed.deldef ? 'qb-armed' : null, title: '이 정의와 그 아래 정의를 지웁니다' })));
    }
    var list = el('div', { cls: 'qb-sents', role: 'list' });
    d.sents.forEach(function (s, k) {
      if (ed && ed.kind === 'sent' && ed.def === i && ed.sent === k) { list.appendChild(sentEditor(sentBody(s), function (v) { applySent(i, k, v); })); return; }
      var ssel = sel && U.selSent === k;
      var li = el('div', { cls: 'qb-sent' + (ssel ? ' qb-sel' : ''), role: 'listitem', tabindex: '0', 'data-k': 'sent-' + i + '-' + k });
      if (U.edit && ssel) {
        var bulb = el('button', { type: 'button', cls: 'qb-bulb', 'data-k': 'bulb', 'aria-label': '이 정의 문장에 할 수 있는 일', 'aria-haspopup': 'menu', 'aria-expanded': String(U.menu),
          onclick: function (e) { e.stopPropagation(); U.menu = !U.menu; renderBody(); var f = E.body.querySelector(U.menu ? '.qb-menu button' : '.qb-bulb'); if (f) f.focus(); } });
        bulb.appendChild(svg(ICON.bulb));
        li.appendChild(bulb);
      }
      fillSent(li, sentBody(s), addrs, candRe);
      li.addEventListener('click', function (e) { sentClick(i, k, e); });
      li.addEventListener('keydown', function (e) {
        if (e.target !== li) return;
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          if (e.key === 'Enter' && U.sel === d.name && U.selSent === k && U.edit && !U.busy) startEdit({ kind: 'sent', def: i, sent: k });
          else { selectDef(d.name, k); renderAll(); }
        }
      });
      list.appendChild(li);
      if (U.edit && ssel && U.menu) list.appendChild(sentMenu(i, k));
    });
    if (ed && ed.kind === 'newsent' && ed.def === i) list.appendChild(sentEditor('', function (v) { applySent(i, -1, v); }));
    box.appendChild(list);
    if (U.edit && sel && !(ed && ed.kind === 'newsent' && ed.def === i))
      box.appendChild(B('+ 정의 문장', function () { if (!U.busy) startEdit({ kind: 'newsent', def: i }); }, { cls: 'qb-add', k: 'addsent', disabled: U.busy, title: '이 정의에 정의 문장을 직접 적어 넣습니다' }));
    E.body.appendChild(box);
    if (ed && ed.kind === 'newdef' && subEnd(defs, ed.def) - 1 === i)
      E.body.appendChild(el('div', { cls: 'qb-def', style: 'padding-left:' + defs[ed.def].level * indent + 'px' }, nameEditor('', function (v) { applyNewDef(ed.def, v); })));
  });
  E.body.scrollTop = top;
  if (E.ed) {
    E.ed.focus({ preventScroll: false });
    try { E.ed.setSelectionRange(E.ed.value.length, E.ed.value.length); } catch (e) {}
    if (E.ed.tagName === 'TEXTAREA') sizeEd(E.ed);
  }
}
// 정의 문장을 글자 그대로, 정의 링크만 누르는 자리로 그린다
function fillSent(li, text, addrs, candRe) {
  tokensOf(text).forEach(function (tk) {
    if (tk.t === 'link' && tk.href.charAt(0) === '#') {
      var target = addrs[tk.href.slice(1)];
      if (target != null) {
        var a = el('span', { cls: 'qb-link', role: 'link', tabindex: '0', text: tk.word });
        a.addEventListener('click', function (e) { e.stopPropagation(); gotoDef(target, false); });
        a.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); gotoDef(target, false); } });
        li.appendChild(a);
      } else li.appendChild(el('span', { cls: 'qb-dead', text: tk.word, title: '이 링크가 가리키는 정의가 정의 트리에 없습니다' }));
      return;
    }
    var s = tk.t === 'link' ? tk.raw : tk.s;
    if (!candRe || tk.t === 'link') { li.appendChild(doc.createTextNode(s)); return; }
    var last = 0, m; candRe.lastIndex = 0;
    while ((m = candRe.exec(s))) {
      if (m.index > last) li.appendChild(doc.createTextNode(s.slice(last, m.index)));
      li.appendChild(el('span', { cls: 'qb-cand', title: '고유어 후보', text: m[0] }));
      last = m.index + m[0].length;
    }
    if (last < s.length) li.appendChild(doc.createTextNode(s.slice(last)));
  });
}
// 한 번 누르면 버튼의 줄이 생기거나 사라져 글이 밀린다. 두 번 누름의 둘째 누름이 다른 자리에 닿아도
// 0.7초 안이면 첫 누름이 닿은 정의 이름이나 정의 문장을 두 번 누른 것으로 본다.
function bodyDouble(e) {
  if (e.detail < 2 || !lastPick || now() - lastPick.at > 700) return;
  e.stopPropagation(); e.preventDefault();
  var p = lastPick; lastPick = null;
  if (!U.edit || U.busy) return;
  var i = indexOfDef(W.defs, p.name);
  if (i < 0) return;
  if (p.sent < 0) { selectDef(p.name); startEdit({ kind: 'name', def: i }); }
  else if (p.sent < W.defs[i].sents.length) { selectDef(p.name, p.sent); startEdit({ kind: 'sent', def: i, sent: p.sent }); }
}
function nameClick(i, e) {
  var d = W.defs[i];
  if (e.detail >= 2) return;
  lastPick = { name: d.name, sent: -1, at: now() };
  if (U.sel === d.name && U.selSent < 0) { U.sel = null; U.menu = false; } else selectDef(d.name);
  disarm('deldef');
  renderAll();
}
function sentClick(i, k, e) {
  var d = W.defs[i];
  if (e.detail >= 2) return;
  lastPick = { name: d.name, sent: k, at: now() };
  selectDef(d.name, k);
  disarm('deldef');
  renderAll();
}
function sentMenu(i, k) {
  var m = el('div', { cls: 'qb-menu', role: 'menu' });
  function it(label, fn) {
    m.appendChild(el('button', { type: 'button', role: 'menuitem', 'data-k': 'm-' + label, onclick: function (e) { e.stopPropagation(); U.menu = false; renderBody(); fn(); } }, label));
  }
  it('직접 고치기', function () { if (!U.busy) startEdit({ kind: 'sent', def: i, sent: k }); });
  it('이 정의 문장에서 고유어 뽑기', function () { CMD.candSent(); });
  it('정의 문장 재작성', function () { CMD.rewrite(); });
  it('한 가지씩 둘로 나누기', function () { CMD.split(); });
  it('다른 정의 아래로 이동', function () { CMD.moveAsk(); });
  it('링크 추가', function () { CMD.addLink(); });
  it('정의 문장 삭제', function () { CMD.delSent(); });
  m.addEventListener('keydown', function (e) {
    var bs = Array.prototype.slice.call(m.querySelectorAll('button')), at = bs.indexOf(doc.activeElement);
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') { e.preventDefault(); bs[(at + 1) % bs.length].focus(); }
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') { e.preventDefault(); bs[(at - 1 + bs.length) % bs.length].focus(); }
  });
  return m;
}

// ---------- 직접 고치기 ----------
function startEdit(ed) {
  if (!U.edit || U.busy) return;
  U.editing = ed; U.menu = false;
  renderBody(true);
  renderStatus();
}
function cancelEdit() { if (U.editing) { U.editing = null; E.ed = null; renderBody(true); } }
function sizeEd(ta) { ta.style.height = 'auto'; ta.style.height = (ta.scrollHeight + 2) + 'px'; }
function editor(node, apply) {
  var done = false;
  function finish(ok, byKey) {
    if (done) return; done = true;
    var v = node.value, ed = U.editing, d0 = ed && ed.def != null ? W.defs[ed.def] : null, n0 = d0 ? d0.sents.length : 0;
    U.editing = null; E.ed = null;
    if (ok) apply(v); else renderAll();
    if (byKey && ed) focusAfterEdit(ed, d0, n0);
  }
  node.addEventListener('keydown', function (e) {
    if (e.key === 'Enter') { if (composing(e)) return; e.preventDefault(); e.stopPropagation(); finish(true, true); }
    else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); finish(false, true); }
  });
  node.addEventListener('blur', function () { if (U.editing && E.ed === node) finish(true); });
  E.ed = node;
  return node;
}
// 글쇠로 고치는 칸을 닫은 뒤: 고치던 정의 문장의 줄이나 정의 이름에 초점을 둔다
function focusAfterEdit(ed, d0, n0) {
  var i = d0 ? W.defs.indexOf(d0) : -1, n = i >= 0 ? d0.sents.length : 0, sel = U.sel == null ? -1 : indexOfDef(W.defs, U.sel);
  if (ed.kind === 'sent' && i >= 0 && n === n0 && focusKey('sent-' + i + '-' + ed.sent)) return;
  if (ed.kind === 'newsent' && i >= 0 && ((n > n0 && focusKey('sent-' + i + '-' + (n - 1))) || focusKey('addsent'))) return;
  if ((ed.kind === 'newdef' || ed.kind === 'root') && sel >= 0 && W.defs[sel] !== d0 && focusKey('name-' + sel)) return;
  if (ed.kind === 'root' && focusKey('addroot')) return;
  if (i >= 0) focusKey('name-' + i);
}
function sentEditor(value, apply) {
  var ta = el('textarea', { cls: 'qb-ed', rows: '1', 'aria-label': '정의 문장' });
  ta.value = value;
  ta.addEventListener('input', function () { sizeEd(ta); });
  return editor(ta, apply);
}
function nameEditor(value, apply) {
  var inp = el('input', { cls: 'qb-nameed', type: 'text', 'aria-label': '정의 이름' });
  inp.value = value;
  return editor(inp, apply);
}
function applySent(i, k, v) {
  var d = W.defs[i];
  v = v.replace(/\s+/g, ' ').trim().replace(/^-( |$)/, '').trim();
  if (!d) { renderAll(); return; }
  if (k < 0) {
    if (v) { pushUndo('정의 문장 추가'); d.sents.push('- ' + v); changed(); }
  } else if (!v) {
    pushUndo('정의 문장 삭제'); d.sents.splice(k, 1); U.selSent = -1; changed(); showNote('정의 문장을 지웠습니다.');
  } else if ('- ' + v !== d.sents[k]) {
    pushUndo('정의 문장 고치기'); d.sents[k] = '- ' + v; changed();
  }
  renderAll();
}
function fixName(v) { return v.replace(/\s+/g, ' ').trim().replace(/^#+\s*/, '').trim(); }
function applyRename(i, v) {
  var d = W.defs[i], name = fixName(v);
  if (!d || !name || name === d.name) { renderAll(); return; }
  if (indexOfDef(W.defs, name) >= 0) { showNote('같은 정의 이름이 이미 있습니다: ' + name); renderAll(); return; }
  pushUndo('정의 이름 변경');
  var old = d.name, oldHref = '#' + addrOf(old), href = '#' + addrOf(name);
  W.defs.forEach(function (x) {
    x.sents = x.sents.map(function (s) {
      return tokensOf(s).map(function (tk) {
        if (tk.t !== 'link') return tk.s;
        if (tk.href !== oldHref) return tk.raw;
        return '[' + (tk.word === old ? name : tk.word) + '](' + href + ')';
      }).join('');
    });
  });
  W.cands.forEach(function (c) { if (c[1] === old) c[1] = name; });
  d.name = name;
  if (U.sel === old) U.sel = name;
  if (U.closed[old]) { delete U.closed[old]; U.closed[name] = 1; }
  if (U.recent[old]) { delete U.recent[old]; U.recent[name] = 1; }
  changed(); renderAll();
}
function addBelow(i) {
  if (U.busy) return;
  if (W.defs[i].level >= 6) { showNote('정의 트리 레벨은 6까지 둘 수 있습니다.'); return; }
  startEdit({ kind: 'newdef', def: i });
}
function applyNewDef(p, v) {
  var name = fixName(v), par = W.defs[p];
  if (!par || !name) { renderAll(); return; }
  if (indexOfDef(W.defs, name) >= 0) { showNote('같은 정의 이름이 이미 있습니다: ' + name); renderAll(); return; }
  pushUndo('정의 추가');
  W.defs.splice(subEnd(W.defs, p), 0, { level: par.level + 1, name: name, sents: [] });
  delete U.closed[par.name];
  selectDef(name);
  changed(); renderAll();
}
function applyNewRoot(v) {
  var name = fixName(v);
  if (!name || W.defs.length) { renderAll(); return; }
  pushUndo('정의 추가');
  W.defs.push({ level: 1, name: name, sents: [] });
  selectDef(name);
  changed(); renderAll();
}
function deleteDef(i) {
  var d = W.defs[i];
  if (!d || U.busy) return;
  pushUndo('정의 삭제');
  var gone = {};
  W.defs.splice(i, subEnd(W.defs, i) - i).forEach(function (x) { gone[x.name] = 1; });
  W.cands.forEach(function (c) { if (gone[c[1]]) c[1] = ''; });
  changed(); renderAll();
}

// ---------- 빌드 산출물 탭 ----------
function renderOuts() {
  clear(E.outs);
  if (!W.outs.length) { E.outs.appendChild(el('div', { cls: 'qb-none', text: '아직 빌드 산출물이 없습니다. 문답에서 만들 것을 말하거나 명령 창에서 빌드 산출물 제작을 고르세요. 가져오기로 파일을 넣을 수도 있습니다.' })); return; }
  W.outs.forEach(function (o, i) {
    E.outs.appendChild(el('div', { cls: 'qb-out' },
      el('div', { cls: 'qb-outhead' }, el('span', { cls: 'qb-outname', text: o[0], title: o[0] }),
        B('내보내기', function () { deliver(o[0], o[1]); }, { k: 'oexp-' + i }),
        B('삭제', function () { W.outs.splice(i, 1); changed(false); renderAll(); }, { k: 'odel-' + i })),
      el('div', { cls: 'qb-pre', tabindex: '0', text: o[1] })));
  });
}

// ---------- 아래 칸 ----------
function renderBottom() {
  clear(E.btabs); clear(E.blist);
  E.btabs.setAttribute('role', 'tablist');
  E.btabs.appendChild(tab('정의 트리 점검 ' + U.sugg.length, U.btab === 'check', function () { U.btab = 'check'; renderBottom(); }, ['정의 트리 점검'], 'btab-check'));
  E.btabs.appendChild(tab('고유어 후보 ' + W.cands.length, U.btab === 'cands', function () { U.btab = 'cands'; renderBottom(); }, ['고유어 후보'], 'btab-cands'));
  E.btabs.appendChild(el('span', { cls: 'qb-sp' }));
  if (U.btab === 'check') {
    var tools = el('span', { cls: 'qb-tools' });
    tools.appendChild(B('문답 빌더에게 넘기기', function () { CMD.handOver(); }, { k: 'hand', disabled: !U.sugg.length }));
    if (U.missing) tools.appendChild(B('링크 걸기 ' + U.missing, function () { CMD.link(); }, { k: 'link', title: '정의 문장에 글자 그대로 쓰인 다른 정의 이름에 링크를 겁니다. 이미 걸린 링크는 그대로 둡니다.' }));
    tools.appendChild(B('다시 점검', function () { CMD.recheck(); }, { k: 'recheck' }));
    E.btabs.appendChild(tools);
    if (!W.defs.length) E.blist.appendChild(el('div', { cls: 'qb-empty', text: '정의가 생기면 여기에 점검 제안이 나옵니다.' }));
    else if (!U.sugg.length) E.blist.appendChild(el('div', { cls: 'qb-empty', text: '제안이 없습니다. 이 화면의 점검은 정의 이름이 쓰인 자리와 링크만 봅니다.' }));
    U.sugg.forEach(function (s, i) {
      var row = el('div', { cls: 'qb-brow qb-click', tabindex: '0', role: 'button', 'data-k': 'sg-' + i, title: s.name + ': ' + s.kind + (s.extra ? ' (' + s.extra + ')' : '') },
        el('span', { cls: 'qb-dot' }), el('span', { cls: 'qb-bname', text: s.name }), el('span', { cls: 'qb-bkind', text: s.kind }), el('span', { cls: 'qb-bextra', text: s.extra }));
      row.addEventListener('click', function () { gotoDef(s.name, true); });
      row.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); gotoDef(s.name, true); } });
      E.blist.appendChild(row);
    });
  } else {
    if (!W.cands.length) E.blist.appendChild(el('div', { cls: 'qb-empty', text: '아직 고유어 후보가 없습니다. 고치기를 켜고 정의 이름을 눌러 고유어 뽑기를 누르거나, 문답 칸의 빠른 말 고유어를 뽑아봐를 누르면 문답 빌더가 뽑은 고유어 후보가 여기에 모입니다.' }));
    W.cands.forEach(function (c, i) {
      E.blist.appendChild(el('div', { cls: 'qb-brow' },
        el('span', { cls: 'qb-dot qb-dim' }), el('span', { cls: 'qb-bname', text: c[0] }),
        el('span', { cls: 'qb-bextra', text: c[1] ? c[1] + '의 정의 문장에 쓰임' : '' }),
        B('정의로 세우기', function () { say('고유어 후보 「' + c[0] + '」를 정의로 세워 줘.'); }, { k: 'cup-' + i }),
        B('버리기', function () { W.cands.splice(i, 1); changed(false); renderAll(); }, { k: 'cdrop-' + i })));
    });
  }
}

// ---------- 문답 칸 ----------
function boldInto(node, text) {
  var re = /\*\*([^*\n]+?)\*\*/g, last = 0, m;
  while ((m = re.exec(text))) {
    if (m.index > last) node.appendChild(doc.createTextNode(text.slice(last, m.index)));
    node.appendChild(el('b', { text: m[1] }));
    last = m.index + m[0].length;
  }
  if (last < text.length) node.appendChild(doc.createTextNode(text.slice(last)));
}
function builderMsg(text) {
  var body = el('div', { cls: 'qb-msgtext' });
  boldInto(body, plain(text));
  return el('div', { cls: 'qb-msg qb-builder' }, el('div', { cls: 'qb-who', text: '문답 빌더' }), body);
}
function atBottom() { return E.log.scrollHeight - E.log.scrollTop - E.log.clientHeight < 24; }
function scrollLog(force) { if (force || atBottom()) E.log.scrollTop = E.log.scrollHeight; }
function renderLog() {
  var stick = atBottom(), top = E.log.scrollTop;
  clear(E.log);
  if (!W.turns.length) E.log.appendChild(builderMsg(FIRST_SAY));
  U.log.forEach(function (x) {
    if (x.k === 'note') E.log.appendChild(el('div', { cls: 'qb-note', text: x.text }));
    else if (x.k === 'err') E.log.appendChild(el('div', { cls: 'qb-err', role: 'alert', text: x.text }));
    else if (x.t.who === 'user') E.log.appendChild(el('div', { cls: 'qb-msg qb-user', text: x.t.text }));
    else E.log.appendChild(builderMsg(x.t.text));
  });
  if (U.busy) { E.prog = el('div', { cls: 'qb-msg qb-builder' }); E.log.appendChild(E.prog); progDraw(true); }
  else {
    E.prog = null;
    // 다시 받기: 차례가 끝나고 마지막 차례의 기록이 있을 때만 문답의 마지막 말 아래에
    if (U.last) E.log.appendChild(B('다시 받기', redo, { cls: 'qb-redo', k: 'redo', title: REDO_TIP }));
  }
  E.log.scrollTop = stick ? E.log.scrollHeight : top;
}
function renderMats() {
  clear(E.mats);
  E.mats.appendChild(B('자료 붙이기', attachPick, { k: 'attach', disabled: U.busy, title: '글로 된 파일을 사용자의 자료로 건넵니다. 문답 칸에 끌어다 놓아도 됩니다.' }));
  E.mats.appendChild(term(el('span', { cls: 'qb-matn', text: '사용자의 자료 ' + W.mats.length }), ['사용자의 자료']));
  W.mats.forEach(function (m, i) {
    E.mats.appendChild(el('span', { cls: 'qb-chip', title: m[0] + ' (' + m[1].length + '자)' }, el('span', { text: m[0] }),
      el('button', { type: 'button', 'aria-label': m[0] + ' 빼기', 'data-k': 'mat-' + i, text: '×', onclick: function () { W.mats.splice(i, 1); changed(false); renderMats(); renderStatus(); } })));
  });
}
function renderChat() {
  E.restart.textContent = U.armed.restart ? '한 번 더 누르면 비웁니다' : '문답 새로 시작';
  E.restart.className = U.armed.restart ? 'qb-armed' : '';
  renderLog(); renderMats();
  clear(E.quick);
  QUICK.forEach(function (q) { E.quick.appendChild(B(q, function () { say(q, q === '점검해봐' ? { sugg: true } : null); }, { k: 'q-' + q, disabled: U.busy })); });
  E.send.textContent = U.busy ? '멈추기' : '보내기';
  E.send.className = 'qb-send' + (U.busy ? ' qb-stop' : '');
}
function restartChat() {
  if (U.busy) return;
  function go() {
    var had = W.turns.length > 0;
    W.turns = []; U.log = [];
    if (had) changed(false);
    if (W.defs.length) U.log.push({ k: 'note', text: '문답을 비웠습니다. 정의 트리는 그대로 있습니다.' });
    renderAll();
  }
  if (W.turns.length) arm('restart', go); else go();
}
function sendBox() {
  var t = E.say.value;
  if (!t.trim()) return;
  send(t, { box: true });
}
// 문답 빌더에게 시키는 말을 곧바로 보낸다
function say(text, opt) {
  if (U.busy) { showNote(BUSY_NOTE); return; }
  if (U.narrow && U.npane !== 'chat') { U.npane = 'chat'; }
  send(text, opt);
}
// 사용자가 채울 내용이 있는 말을 말 적는 칸에 채운다
function fillSay(text, caret) {
  if (U.busy) { showNote(BUSY_NOTE); return; }
  if (!U.panes.chat) U.panes.chat = true;
  if (U.narrow) U.npane = 'chat';
  renderAll();
  E.say.value = text; sizeSay(); E.say.focus();
  try { E.say.setSelectionRange(caret, caret); } catch (e) {}
}
function attachPick() { if (!U.busy) pickFiles(true, attach); }
async function attach(files) {
  if (U.busy || !files.length) return;
  var good = [], bad = [];
  for (var i = 0; i < files.length; i++) {
    var text = await readTextFile(files[i]), name = files[i].name, at = -1;
    if (text == null) { bad.push(name); continue; }
    if (text.length > MAXMAT) text = text.slice(0, MAXMAT);
    W.mats.forEach(function (m, k) { if (m[0] === name) at = k; });
    if (at >= 0) W.mats[at][1] = text; else W.mats.push([name, text]);
    good.push(name);
  }
  if (bad.length) showErr('글로 된 파일만 받습니다. ' + bad.join(', ') + '은 넣지 않았습니다.');
  if (!good.length) return;
  changed(false); renderMats();
  send('사용자의 자료 ' + good.map(function (n) { return '「' + n + '」'; }).join(', ') + '를 건넵니다.');
}

// ---------- 진행 표시 ----------
// again: 요청 다시 보내기를 하는 동안인지
function progStart(again) {
  PROG.t0 = now(); PROG.p = null; PROG.again = !!again;
  if (PROG.timer) clearInterval(PROG.timer);
  PROG.timer = setInterval(function () { progDraw(); }, 1000);
  progDraw();
}
function progShow(p) { PROG.p = p; progDraw(); }
function progEnd() { if (PROG.timer) clearInterval(PROG.timer); PROG.timer = null; PROG.p = null; }
function progDraw(noScroll) {
  if (!E.prog || !E.prog.isConnected) return;
  var stick = atBottom(), p = PROG.p, line = '', said = RUN.says.slice();
  if (p && p.say) said.push(p.say);
  clear(E.prog);
  E.prog.appendChild(el('div', { cls: 'qb-who', text: '문답 빌더' }));
  if (!p || p.state === 'wait') E.prog.appendChild(el('div', { cls: 'qb-wait', text: (PROG.again ? '다시 보내고 있습니다 … ' : '… ') + Math.floor((now() - PROG.t0) / 1000) + '초' }));
  else {
    if (p.state === 'think') line = p.text ? '생각하고 있습니다 · ' + p.text.replace(/\s+/g, ' ').trim().slice(-140) : '생각하고 있습니다';
    else if (p.state === 'def') line = '정의를 작성하고 있습니다' + (p.count ? ' · ' + p.name + ' (' + p.count + '개째)' : '');
    else line = '답을 받고 있습니다';
    E.prog.appendChild(el('div', { cls: 'qb-prog', text: line }));
  }
  if (said.length) { var body = el('div', { cls: 'qb-msgtext' }); boldInto(body, plain(said.join('\n\n'))); E.prog.appendChild(body); }
  if (!noScroll && stick) E.log.scrollTop = E.log.scrollHeight;
}

// ---------- 상태 줄 ----------
function renderStatus() {
  clear(E.status);
  var n = W.defs.length, m = 0, deep = 0;
  W.defs.forEach(function (d) { m += d.sents.length; if (d.level > deep) deep = d.level; });
  function sp(text) { var s = el('span', { text: text }); E.status.appendChild(s); return s; }
  term(sp('정의 ' + n + ' · 정의 문장 ' + m), ['정의', '정의 문장']);
  if (n) term(sp('정의 트리 레벨 ' + deep + '까지 작성'), ['정의 트리 레벨']);
  if (U.sel != null) term(sp(U.selSent >= 0 ? '고른 줄은 정의 문장' : '고른 줄은 정의 이름'), [U.selSent >= 0 ? '정의 문장' : '정의 이름']);
  sp('점검 제안 ' + U.sugg.length + ' · 고유어 후보 ' + W.cands.length);
  E.status.appendChild(el('span', { cls: 'qb-sp' }));
  if (saveFeature()) sp(U.unit ? U.unit.name + ' · ' + (U.dirty ? '저장 안 한 변경 있음' : '저장함') : listOpen() ? '저장한 적 없음' : '브라우저에만 남아 있음');
  sp(CL.inside ? 'Claude' : !CFG.url.trim() ? 'LLM 설정 안 함' : CFG.model.trim() ? 'LLM ' + CFG.model.trim() : 'LLM 설정함');
  if (!CL.inside && MCP.servers.length) sp('MCP ' + MCP.servers.length);
}

// ---------- 용어 풀이 ----------
function glossInit() {
  var timer = null, cur = null;
  function reset() { if (timer) { clearTimeout(timer); timer = null; } cur = null; clear(E.gloss); E.gloss.hidden = true; }
  function show(t) {
    clear(E.gloss);
    t.getAttribute('data-qb-term').split('|').forEach(function (name) {
      E.gloss.appendChild(el('div', { cls: 'qb-gname', text: name }));
      (GLOSS[name] || []).forEach(function (s) { E.gloss.appendChild(el('div', { cls: 'qb-gsent', text: s })); });
    });
    E.gloss.hidden = false;
    E.gloss.scrollTop = 0;
  }
  function termOf(e) { return e.target && e.target.closest ? e.target.closest('[data-qb-term]') : null; }
  BOX.addEventListener('mouseover', function (e) {
    var t = termOf(e);
    if (t === cur) return;
    reset();
    if (!t) return;
    cur = t; timer = setTimeout(function () { timer = null; if (cur === t) show(t); }, 300);
  });
  BOX.addEventListener('mouseleave', reset);
  BOX.addEventListener('mousedown', reset);
  BOX.addEventListener('focusin', function (e) { var t = termOf(e); if (t && t.matches(':focus-visible')) { reset(); cur = t; show(t); } });
  BOX.addEventListener('focusout', function (e) { if (termOf(e)) reset(); });
}
// ---------- 명령, 명령 창, LLM과 MCP 설정, 글쇠, 시작 ----------
function selDef() { var i = U.sel == null ? -1 : indexOfDef(W.defs, U.sel); return i < 0 ? null : W.defs[i]; }
function selSent() { var d = selDef(); return d && U.selSent >= 0 && U.selSent < d.sents.length ? plain(sentBody(d.sents[U.selSent])) : null; }
function q(s) { return '「' + s + '」'; }
function onSent(fn) { var d = selDef(), s = selSent(); if (d && s != null) fn('정의 ' + q(d.name) + '의 정의 문장 ' + q(s), d); }

var CMD = {
  candLevel: function () { var d = selDef(); if (d) say('정의 트리 레벨 ' + d.level + '의 정의 문장 전체에서 고유어를 뽑아봐.' + SUF); },
  candDef: function () { var d = selDef(); if (d) say('정의 ' + q(d.name) + '의 정의 문장에서 고유어를 뽑아봐.' + SUF); },
  candSent: function () { onSent(function (p) { say(p + '에서 고유어를 뽑아봐.' + SUF); }); },
  recheck: function () { afterTree(); U.panes.bottom = true; U.btab = 'check'; renderAll(); },
  handOver: function () { if (U.sugg.length) say('정의 트리 점검 도구의 제안을 보고 수정하거나 질문해 줘.', { sugg: true }); },
  link: function (fromCmd) {
    if (!U.missing) { if (fromCmd) showNote('빠진 링크가 없습니다.'); return; }
    if (U.busy) { showNote(BUSY_NOTE); return; }
    cancelEdit(); pushUndo('링크 걸기');
    var n = linkAll(W.defs);
    changed(); showNote('링크 ' + n + '개를 걸었습니다.'); renderAll();
  },
  restartNow: function () {
    if (U.busy) return;
    disarm('restart');
    var had = W.turns.length > 0;
    W.turns = []; U.log = [];
    if (had) changed(false);
    if (W.defs.length) U.log.push({ k: 'note', text: '문답을 비웠습니다. 정의 트리는 그대로 있습니다.' });
    renderAll();
  },
  askMissing: function () { var d = selDef(); if (d) say('정의 ' + q(d.name) + '에 빠진 내용이 있는지 질문해 줘.'); },
  suggest: function () { var d = selDef(); if (d) say('정의 ' + q(d.name) + '에 적을 내용을 제안해 줘.'); },
  renameAsk: function () { var d = selDef(); if (d) { var t = '정의 ' + q(d.name) + '의 정의 이름을 「」로 바꿔 줘.'; fillSay(t, t.lastIndexOf('「」') + 1); } },
  rewrite: function () { onSent(function (p) { say(p + '을 다시 작성해 줘.'); }); },
  split: function () { onSent(function (p) { say(p + '을 한 가지씩 둘로 나눠 줘.'); }); },
  moveAsk: function () { onSent(function (p) { var t = p + '을 정의 「」 아래로 옮겨 줘.'; fillSay(t, t.lastIndexOf('「」') + 1); }); },
  addLink: function () { onSent(function (p) { say(p + '에서 다른 정의를 가리키는 말에 링크를 추가해 줘.'); }); },
  delSent: function () {
    if (U.busy) { showNote(BUSY_NOTE); return; }
    onSent(function (p, d) {
      cancelEdit(); pushUndo('정의 문장 삭제');
      d.sents.splice(U.selSent, 1); U.selSent = -1; U.menu = false;
      addUserTurn(p + '을 삭제했습니다.');
      changed(); renderAll(); scrollLog(true);
    });
  }
};
// 명령 목록 (적은 차례대로 보인다)
var COMMANDS = [
  { n: '고유어 뽑기: 고른 정의의 정의 트리 레벨', need: 'def', run: CMD.candLevel },
  { n: '고유어 뽑기: 고른 정의', need: 'def', run: CMD.candDef },
  { n: '고유어 뽑기: 고른 정의 문장', need: 'sent', run: CMD.candSent },
  { n: '정의 트리 점검', run: CMD.recheck },
  { n: '정의 트리 점검: 제안을 문답 빌더에게 넘기기', run: CMD.handOver },
  { n: '링크 걸기: 빠진 링크를 모두 채우기', run: function () { CMD.link(true); } },
  { n: '되돌리기: 정의 트리를 바로 앞으로', run: function () { undo(); } },
  { n: '다시 받기: 마지막 답을 버리고 같은 말로 다시', off: function () { return U.last ? '' : '다시 받을 답이 없습니다'; }, run: function () { redo(); } },
  { n: '문답 새로 시작: 정의 트리는 그대로 두고 문답만 비우기', run: CMD.restartNow },
  { n: '빠진 내용 질문: 고른 정의', need: 'def', run: CMD.askMissing },
  { n: '제안 받기: 고른 정의', need: 'def', run: CMD.suggest },
  { n: '제안 요청', run: function () { say('제안해 줘'); } },
  { n: '정의 이름 변경: 고른 정의', need: 'def', run: CMD.renameAsk },
  { n: '정의 문장 재작성: 고른 정의 문장', need: 'sent', run: CMD.rewrite },
  { n: '정의 문장을 한 가지씩 둘로 나누기: 고른 정의 문장', need: 'sent', run: CMD.split },
  { n: '정의 문장을 다른 정의 아래로 이동: 고른 정의 문장', need: 'sent', run: CMD.moveAsk },
  { n: '정의 문장 삭제: 고른 정의 문장', need: 'sent', run: CMD.delSent },
  { n: '다음 정의 트리 레벨로 이동', run: function () { say('다음 정의 트리 레벨로 이동해 줘.'); } },
  { n: '겹치는 정의 문장 찾기', run: function () { say('겹치는 정의 문장을 찾아 줘.'); } },
  { n: '정의 문장을 한 가지씩 나누기: 정의 트리 전체', run: function () { say('한 가지보다 많이 적은 정의 문장을 찾아 한 가지씩 나눠 줘.'); } },
  { n: '최상위 정의의 첫 정의 문장부터 재작성', run: function () { say('최상위 정의의 첫 정의 문장부터 다시 작성해 줘.'); } },
  { n: '빌드 산출물 제작', run: function () { say('빌드 산출물을 제작해 줘.'); } },
  { n: '저장 (Ctrl+S)', show: function () { return saveFeature(); }, run: function () { saveUnit(); } },
  { n: '새 정의 트리', show: function () { return saveFeature() && listOpen(); }, run: function () { newTree(); } },
  { n: '폴더 열기', show: function () { return FS.can && !CL.inside; }, run: function () { dirPick(!FS.dir && !!FS.stored); } },
  { n: '내보내기: 정의 트리 (정의_트리.md)', run: function () { exportTree(); } },
  { n: '내보내기: 여러 파일 정의 트리 (정의_트리.zip)', show: function () { return !CL.inside; }, run: function () { exportMany(); } },
  { n: '내보내기: 작업 전체 (문답, 정의 트리, 사용자의 자료, 빌드 산출물)', run: function () { exportWork(); } },
  { n: '가져오기: 정의 트리 파일 또는 작업 파일', run: function () { importPick('tree'); } },
  { n: '가져오기: 빌드 산출물 파일', run: function () { importPick('out'); } },
  { n: '프로젝트 파일 보기: zip 파일 열기', run: function () { pvPickZip(); } },
  { n: '프로젝트 파일 보기: 폴더 열기', run: function () { pvPickFolder(); } },
  { n: '프로젝트 파일 보기: 닫기', show: function () { return !!PV.files; }, run: function () { pvClose(); } },
  { n: 'LLM과 MCP 설정', show: function () { return !CL.inside; }, run: function () { openSettings(); } }
];

// ---------- 창 ----------
function closeWin(noFocus) {
  if (!E.veil) return;
  var v = E.veil, onClose = v._onClose, back = v._back;
  E.veil = null;
  if (v.parentNode) v.parentNode.removeChild(v);
  if (onClose) onClose();
  if (!noFocus && back && back.isConnected) { try { back.focus(); } catch (e) {} }
}
function openWin(win, onClose) {
  closeWin(true);
  var v = el('div', { cls: 'qb-veil' }, win);
  v._onClose = onClose; v._back = doc.activeElement && BOX.contains(doc.activeElement) ? doc.activeElement : null;
  v.addEventListener('mousedown', function (e) { if (e.target === v) { e.preventDefault(); closeWin(); } });
  BOX.appendChild(v); E.veil = v;
  return v;
}
// 명령 창
function openCmd() {
  var inp = el('input', { cls: 'qb-cmdin', type: 'text', placeholder: '명령 이름을 적으세요', 'aria-label': '명령 이름', role: 'combobox', 'aria-expanded': 'true', autocomplete: 'off', spellcheck: 'false' });
  var list = el('div', { cls: 'qb-cmds', role: 'listbox' }), shown = [], at = 0;
  function why(c) {
    if (c.need === 'def' && !selDef()) return '정의를 먼저 고르세요';
    if (c.need === 'sent' && selSent() == null) return '정의 문장을 먼저 고르세요';
    if (c.off) return c.off();
    return '';
  }
  function run(c) { if (why(c)) return; closeWin(true); c.run(); }
  function draw() {
    var f = inp.value.trim().toLowerCase();
    shown = COMMANDS.filter(function (c) { return (!c.show || c.show()) && c.n.toLowerCase().indexOf(f) >= 0; });
    if (at >= shown.length) at = Math.max(0, shown.length - 1);
    clear(list);
    shown.forEach(function (c, i) {
      var w = why(c), row = el('div', { cls: 'qb-cmd' + (i === at ? ' qb-cur' : '') + (w ? ' qb-off' : ''), role: 'option', 'aria-selected': String(i === at), 'aria-disabled': w ? 'true' : null },
        el('span', { text: c.n }), w ? el('span', { cls: 'qb-why', text: w }) : null);
      row.addEventListener('mousedown', function (e) { e.preventDefault(); });
      row.addEventListener('click', function () { run(c); });
      row.addEventListener('mousemove', function () { if (at !== i) { at = i; draw(); } });
      list.appendChild(row);
    });
    if (!shown.length) list.appendChild(el('div', { cls: 'qb-empty', text: '맞는 명령이 없습니다' }));
    var cur = shown.length ? list.children[at] : null;
    if (cur && cur.scrollIntoView) cur.scrollIntoView({ block: 'nearest' });
  }
  inp.addEventListener('input', function () { at = 0; draw(); });
  inp.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowDown') { e.preventDefault(); if (shown.length) { at = (at + 1) % shown.length; draw(); } }
    else if (e.key === 'ArrowUp') { e.preventDefault(); if (shown.length) { at = (at - 1 + shown.length) % shown.length; draw(); } }
    else if (e.key === 'Enter' && !composing(e)) { e.preventDefault(); if (shown[at]) run(shown[at]); }
  });
  openWin(el('div', { cls: 'qb-win', role: 'dialog', 'aria-label': '명령 찾기' }, inp, list));
  draw(); inp.focus();
}

// LLM과 MCP 설정
function field(label, input) { return el('label', { cls: 'qb-f' }, el('span', { text: label }), input); }
function bind(input, key) {
  input.value = CFG[key];
  input.addEventListener('input', function () { CFG[key] = input.value; renderStatus(); });
  return input;
}
function check(label, key) {
  var c = el('input', { type: 'checkbox' });
  c.checked = !!CFG[key];
  c.addEventListener('change', function () { CFG[key] = c.checked; });
  return el('label', { cls: 'qb-chk' }, c, el('span', { text: label }));
}
function renderSettingsStatus() { if (E.mcpStatus && E.mcpStatus.isConnected) E.mcpStatus.textContent = MCP.status; }
function openSettings() {
  if (CL.inside) return;
  if (E.veil && E.veil._settings) return;
  var url = bind(el('input', { type: 'text', placeholder: 'http://llm.example/v1', autocomplete: 'off', spellcheck: 'false', inputmode: 'url' }), 'url');
  var effort = bind(el('input', { type: 'text', placeholder: '보내지 않음', list: 'qb-effort', autocomplete: 'off' }), 'effort');
  var dl = el('datalist', { id: 'qb-effort' });
  ['none', 'minimal', 'low', 'medium', 'high', 'xhigh', 'max'].forEach(function (v) { dl.appendChild(el('option', { value: v })); });
  var rows = el('div'), json = el('textarea', { cls: 'qb-json', rows: '7', spellcheck: 'false' }), msg = el('div', { cls: 'qb-msgline', 'aria-live': 'polite' });
  E.mcpStatus = el('div', { cls: 'qb-sub', text: MCP.status });
  function syncJson() { json.value = mcpJsonText(); }
  function drawRows() {
    clear(rows);
    CFG.mcp.forEach(function (m, i) {
      var auth = m.headers.Authorization, raw = !!auth && !/^Bearer /.test(auth);
      var name = el('input', { cls: 'qb-mname', type: 'text', 'aria-label': 'MCP 이름', autocomplete: 'off' }); name.value = m.name;
      var u = el('input', { cls: 'qb-murl', type: 'text', placeholder: 'http://mcp.example/mcp', 'aria-label': 'MCP 주소', autocomplete: 'off', spellcheck: 'false' }); u.value = m.url;
      var tok = el('input', { cls: 'qb-mtok', type: 'password', placeholder: '토큰', 'aria-label': 'MCP 토큰', autocomplete: 'off' });
      tok.value = auth == null ? '' : raw ? auth : auth.replace(/^Bearer /, '');
      name.addEventListener('input', function () { m.name = name.value; syncJson(); });
      u.addEventListener('input', function () { m.url = u.value; syncJson(); });
      tok.addEventListener('input', function () {
        if (!tok.value) delete m.headers.Authorization; else m.headers.Authorization = raw ? tok.value : 'Bearer ' + tok.value;
        syncJson();
      });
      rows.appendChild(el('div', { cls: 'qb-mrow' }, name, u, tok, B('삭제', function () { CFG.mcp.splice(i, 1); drawRows(); syncJson(); }, { cls: 'qb-mdel', k: 'mdel-' + i })));
    });
  }
  function apply() {
    var r;
    try { r = readMcpJson(json.value); } catch (e) { msg.textContent = 'mcp.json을 읽지 못했습니다. JSON인지 확인해 주세요.'; return; }
    CFG.mcp = r.list; drawRows();
    msg.textContent = 'MCP ' + r.list.length + '개를 읽었습니다.' + (r.skipped ? ' 명령으로 띄우는 MCP ' + r.skipped + '개는 브라우저에서 쓸 수 없어 뺐습니다.' : '') + (r.hasVar ? ' headers에 ${input:…}이 있으면 토큰으로 바꿔 적어 주세요.' : '');
  }
  drawRows(); syncJson();
  var win = el('div', { cls: 'qb-win qb-setwin', role: 'dialog', 'aria-label': 'LLM과 MCP 설정' },
    el('div', { cls: 'qb-winhead' }, el('span', { text: 'LLM과 MCP 설정' }), B('닫기', function () { closeWin(); }, { k: 'setclose' })),
    el('div', { cls: 'qb-winbody' },
      field('주소 (OpenAI 호환 형식)', url),
      field('모델', bind(el('input', { type: 'text', autocomplete: 'off', spellcheck: 'false' }), 'model')),
      field('키 (없으면 비움)', bind(el('input', { type: 'password', autocomplete: 'off' }), 'key')),
      check('키와 MCP 토큰을 이 브라우저에 기억', 'remember'),
      check('답을 스트리밍 (stream)', 'stream'),
      el('div', { cls: 'qb-sec', text: 'LLM에 함께 보내는 값 (비우면 보내지 않음)' }),
      el('div', { cls: 'qb-grid' },
        field('추론 (reasoning_effort)', effort),
        field('temperature', bind(el('input', { type: 'text', placeholder: '보내지 않음', inputmode: 'decimal', autocomplete: 'off' }), 'temperature')),
        field('top_p', bind(el('input', { type: 'text', placeholder: '보내지 않음', inputmode: 'decimal', autocomplete: 'off' }), 'top_p')),
        field('max_tokens', bind(el('input', { type: 'text', placeholder: '보내지 않음', inputmode: 'numeric', autocomplete: 'off' }), 'max_tokens'))),
      dl,
      field('그 밖의 값 (JSON. 요청에 그대로 합침)', bind(el('textarea', { cls: 'qb-json', rows: '2', style: 'min-height:52px', spellcheck: 'false', placeholder: '{"chat_template_kwargs": {"enable_thinking": false}}' }), 'extra')),
      el('div', { cls: 'qb-sec', text: 'MCP' }),
      E.mcpStatus,
      rows,
      el('div', { cls: 'qb-btnrow' },
        B('MCP 추가', function () {
          var n = 1; while (CFG.mcp.some(function (m) { return m.name === 'mcp' + n; })) n++;
          CFG.mcp.push({ name: 'mcp' + n, url: '', headers: {} }); drawRows(); syncJson();
          var last = rows.lastChild && rows.lastChild.querySelector('.qb-murl'); if (last) last.focus();
        }, { k: 'madd' }),
        B('mcp.json 파일 열기', function () { pickFiles(false, function (fs) { fs[0].text().then(function (t) { json.value = t.replace(/^\uFEFF/, ''); apply(); }); }); }, { k: 'mopen' })),
      field('mcp.json (VSCode 형식. 붙여 넣고 적용을 누르면 위 목록이 바뀜)', json),
      el('div', { cls: 'qb-btnrow' }, B('mcp.json 적용', apply, { k: 'mapply' })),
      msg),
    el('div', { cls: 'qb-winfoot', text: '설정은 이 브라우저에만 남고 페이지에는 적히지 않습니다.' }));
  win.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' && !composing(e) && e.target.tagName === 'INPUT' && e.target.type !== 'checkbox') { e.preventDefault(); closeWin(true); E.say.focus(); }
  });
  var v = openWin(win, function () { saveCfg(); E.mcpStatus = null; renderAll(); });
  v._settings = true;
  url.focus();
}

// ---------- 글쇠 ----------
function onKey(e) {
  var a = doc.activeElement;
  if (a && a !== doc.body && a !== doc.documentElement && !BOX.contains(a)) return;
  var mod = e.ctrlKey || e.metaKey;
  if (mod && e.shiftKey && !e.altKey && (e.key === 'P' || e.key === 'p')) { e.preventDefault(); e.stopPropagation(); openCmd(); return; }
  if (mod && !e.shiftKey && !e.altKey && (e.key === 's' || e.key === 'S')) { if (saveFeature()) { e.preventDefault(); e.stopPropagation(); saveUnit(); } return; }
  if (e.key === 'Escape') {
    if (E.veil) { e.preventDefault(); e.stopPropagation(); closeWin(); }
    else if (U.menu) { e.preventDefault(); U.menu = false; renderBody(); var b = E.body.querySelector('.qb-bulb'); if (b) b.focus(); }
    else if (U.editing || composing(e)) return;
    else if (disarmAll()) renderAll();
    else if (U.busy) { e.preventDefault(); stopSend(); }
  }
}

// ---------- 시작 ----------
function becomeOutside() {
  dirInit();
  renderAll();
  if (!CFG.url.trim()) openSettings();
}
function initClaude() {
  CL.ready = Promise.resolve().then(function () { return window.claude.use('sample'); }).catch(function () { return null; }).then(function (s) {
    if (typeof s === 'function') { CL.sample = s; return s; }
    CL.inside = false; becomeOutside(); return null;
  });
  CL.dlReady = Promise.resolve().then(function () { return window.claude.use('downloads'); }).catch(function () { return null; }).then(function (d) { CL.downloads = d || null; return CL.downloads; });
  var hot = window.claude.hot;
  if (!hot) return;
  try {
    if (hot.ready) Promise.resolve(typeof hot.ready === 'function' ? hot.ready() : hot.ready).then(function (prev) {
      if (!prev || typeof prev !== 'object' || !(Array.isArray(prev.defs) || Array.isArray(prev.turns))) return;
      var w = readWork(prev, emptyWork());
      W.turns = w.turns; W.defs = w.defs; W.mats = w.mats; W.cands = w.cands; W.outs = w.outs;
      U.log = W.turns.map(function (t) { return { k: 'turn', t: t }; });
      U.last = null;
      afterTree(); saveWork(); renderAll();
    }).catch(function () {});
    var snap = function () { return workFile(); };
    if (typeof hot.snapshot === 'function') hot.snapshot(snap); else hot.snapshot = snap;
  } catch (e) {}
}
function init() {
  loadWork(); loadCfg();
  try { var sz = JSON.parse(lsGet(KEY_LAYOUT) || 'null'); if (sz) ['left', 'chat', 'bottom'].forEach(function (k) { if (typeof sz[k] === 'number' && sz[k] > 0) U.size[k] = sz[k]; }); } catch (e) {}
  U.edit = lsGet(KEY_VIEW) === 'edit';
  U.log = W.turns.map(function (t) { return { k: 'turn', t: t }; });
  afterTree();
  if (!CL.inside) dirInit();
  mount();
  pvInit();
  renderAll(); sizeSay(); scrollLog(true);
  if (CL.inside) initClaude();
  else {
    if (CONF && CF.pageId) cfList();
    if (!CFG.url.trim()) openSettings();
  }
  // 웹 페이지 파일의 화면은 처음 열릴 때 초점을 말 적는 칸에 둔다
  if (!CONF) focusSay();
}
init();
})();
